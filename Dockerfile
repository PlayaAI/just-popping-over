FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run check && npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /src/dist/index.html /src/dist/guest.html /src/dist/versions.html /src/dist/server.js ./dist/
COPY scripts/inbox.mjs ./scripts/
RUN mkdir /data && chown node:node /data
ARG COMMIT=dev
ENV NODE_ENV=production PORT=9000 DATA_DIR=/data TRUST_PROXY=1 COMMIT=$COMMIT
USER node
VOLUME /data
EXPOSE 9000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s CMD wget -qO- http://127.0.0.1:9000/api/health || exit 1
CMD ["node", "dist/server.js"]
