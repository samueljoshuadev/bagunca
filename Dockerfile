FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY server.js ./
COPY games/ games/
COPY lib/ lib/
COPY public/ public/
USER node
ENV DATA_DIR=/data PORT=3210
EXPOSE 3210
CMD ["node","server.js"]
