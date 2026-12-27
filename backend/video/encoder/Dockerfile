FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY server.mjs /srv/server.mjs
USER node
WORKDIR /tmp
EXPOSE 8080
CMD ["node","/srv/server.mjs"]
