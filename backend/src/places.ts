import { variants } from "./languages.ts";
import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, route, type Bindings } from "./http.ts";
import { withDatabase } from "./database.ts";

export const placeManagement = new Hono<{ Bindings: Bindings }>();
const path = route("/api/v1/admin/regions");
const missing = () => new ApiFailure(404, "NOT_FOUND");
placeManagement.get(path, async (c) =>
  c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const [{ countries, cities, areas }] = await sql`select
      coalesce((select jsonb_agg(x order by name) from (select 'country' kind,id,name,translations,languages from trip.countries)x),'[]') countries,
      coalesce((select jsonb_agg(x order by name) from (select 'city' kind,id,name,translations,languages,country_id "countryId",lat,lng,radius_km "radiusKm" from trip.cities)x),'[]') cities,
      coalesce((select jsonb_agg(x order by name) from (select 'area' kind,id,name,translations,languages,city_id "cityId" from trip.regions)x),'[]') areas`;
      return S.Places.parse([...countries, ...cities, ...areas]);
    }),
  ),
);

function handlePlaceError(e: unknown): never {
  if (e && typeof e === "object" && "code" in e) {
    if (e.code === "23505") throw new ApiFailure(409, "PLACE_EXISTS");
    if (e.code === "23503") throw new ApiFailure(409, "PLACE_LINKED");
  }
  throw e;
}
const tables = { country: "countries", city: "cities", area: "regions" };
placeManagement.delete(path, async (c) => {
  const key = S.PlaceKey.safeParse(c.req.query());
  if (!key.success) throw new ApiFailure(400, "INVALID_INPUT");
  const { kind, id } = key.data;
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (kind === "city")
        await tx`delete from trip.regions where city_id=${id} and id=${id}`;
      const rows =
        await tx`delete from trip.${tx(tables[kind])} where id=${id} returning id`;
      if (!rows.length) throw missing();
    }),
  ).catch(handlePlaceError);
  return c.json({ ok: true });
});
placeManagement.on(["POST", "PUT"], path, async (c) => {
  const p = await body(c, S.Place);
  const create = c.req.method === "POST";
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      const enabled =
        await tx`select code from trip.languages where enabled for share`;
      const codes = new Set(enabled.map((row) => row.code));
      const translations = Object.fromEntries(
        Object.entries(p.translations).map(([code, name]) => [
          code.toLowerCase(),
          name,
        ]),
      );
      if (
        !translations.en ||
        [...Object.keys(translations), ...p.languages].some(
          (code) => !codes.has(code.toLowerCase()),
        )
      )
        throw new ApiFailure(400, "INVALID_INPUT");
      if (!create) {
        const [previous] =
          await tx`select translations from trip.${tx(tables[p.kind])} where id=${p.id} for update`;
        for (const [code, value] of Object.entries(
          previous?.translations ?? {},
        ))
          if (!codes.has(code.toLowerCase()))
            translations[code] = String(value);
      }
      const values = {
        name: p.name,
        translations: tx.json(translations),
        languages: tx.json(p.languages),
      };
      const table = tx(tables[p.kind]);
      const parent =
        p.kind === "area"
          ? (
              await tx`select n.name country,c.name city from trip.cities c join trip.countries n on c.country_id=n.id where c.id=${p.cityId} for share`
            )[0]
          : null;
      if (p.kind === "area" && !parent) throw missing();
      const fields =
        p.kind === "country"
          ? values
          : p.kind === "city"
            ? {
                ...values,
                country_id: p.countryId,
                lat: p.lat,
                lng: p.lng,
                radius_km: p.radiusKm,
              }
            : {
                ...values,
                city_id: p.cityId,
                country: parent?.country,
                city: parent?.city,
              };
      if (create)
        await tx`insert into trip.${table} ${tx({ id: p.id, ...fields })}`;
      else if (
        !(
          await tx`update trip.${table} set ${tx(fields)} where id=${p.id} returning id`
        ).length
      )
        throw missing();
      if (p.kind === "city" && create) {
        await tx`insert into trip.regions(id,city_id,country,city,name,translations) select ${p.id},${p.id},name,${p.name},'全市','{"en":"Citywide","ja":"市内全域"}' from trip.countries where id=${p.countryId}`;
      }
      if (p.kind !== "area" && !create) {
        await tx`update trip.regions r set city=c.name,country=n.name from trip.cities c join trip.countries n on n.id=c.country_id
 where r.city_id=c.id and ${p.kind === "country" ? tx`n.id=${p.id}` : tx`c.id=${p.id}`}`;
      }
    }),
  ).catch(handlePlaceError);
  return c.json({ ok: true });
});

type Names = {
  name: string;
  translations: Record<string, string>;
  languages: string[];
};
function localize(place: Names, keys: string[], enabled: Set<string>) {
  if (!keys.length) return place.name;
  if (
    place.languages.length &&
    !place.languages.some((tag) => keys.includes(tag.toLowerCase()))
  )
    return null;
  for (const key of keys) {
    if (!enabled.has(key)) continue;
    const label = Object.entries(place.translations).find(
      ([code]) => code.toLowerCase() === key,
    )?.[1];
    if (label) return label;
  }
  return place.name;
}
export async function regionList(
  sql: postgres.Sql,
  q: ReturnType<typeof S.Coordinates.parse>,
  id?: string | string[],
  includePopular = false,
) {
  const point =
    q.lng && q.lat
      ? sql`gis.st_setsrid(gis.st_makepoint(${Number(q.lng)}::float8,${Number(q.lat)}::float8),4326)::gis.geography`
      : sql`null::gis.geography`;
  const rows =
    await sql`select r.id,r.city_id,n.id country_id,jsonb_build_object('name',r.name,'translations',r.translations,'languages',r.languages) area,
 ${q.locale ? sql`(select jsonb_agg(code) from trip.languages where enabled)` : sql`null`} enabled_codes,
 ${
   includePopular
     ? sql`r.city_id in (select rr.city_id from trip.articles a join trip.regions rr on rr.id=a.region_id left join trip.placements p on p.post_id=a.id
 where a.published_at<=now() and coalesce(p.recommended,true) group by rr.city_id order by count(*) desc,rr.city_id limit 12)`
     : sql`false`
 } popular,
 jsonb_build_object('name',c.name,'translations',c.translations,'languages',c.languages) city,
 jsonb_build_object('name',n.name,'translations',n.translations,'languages',n.languages) country,${q.lng && q.lat ? sql`case when gis.st_dwithin(c.center,${point},c.radius_km*1000) then gis.st_distance(c.center,${point}) end` : sql`null`} distance
 from trip.regions r join trip.cities c on c.id=r.city_id join trip.countries n on n.id=c.country_id
 ${Array.isArray(id) ? sql`where r.id in ${sql(id)}` : id ? sql`where r.id=${id}` : sql``} order by (r.id='sz') desc,n.name,c.name,(r.id=c.id) desc,r.name,r.id`;
  let locatedId: string | null = null,
    nearest = Infinity;
  const keys = q.locale ? variants(q.locale) : [];
  const enabled = new Set<string>(rows[0]?.enabled_codes ?? []);
  const items = [];
  for (const row of rows) {
    const country = localize(row.country, keys, enabled),
      city = localize(row.city, keys, enabled),
      name = localize(row.area, keys, enabled);
    if (!country || !city || !name) continue;
    if (row.distance != null && row.distance < nearest) {
      nearest = row.distance;
      locatedId = row.id;
    }
    items.push({
      id: row.id,
      cityId: row.city_id,
      countryId: row.country_id,
      popular: row.popular,
      name,
      city,
      country,
    });
  }
  return S.Regions.parse({ items, locatedId });
}
