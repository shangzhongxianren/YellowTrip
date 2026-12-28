FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-noto-cjk && rm -rf /var/lib/apt/lists/*
COPY server.mjs /srv/server.mjs
RUN ln -s /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc /tmp/font.ttc
USER node
WORKDIR /tmp
EXPOSE 8080
CMD ["node","/srv/server.mjs"]
