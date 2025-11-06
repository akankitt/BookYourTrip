FROM node:20-alpine

WORKDIR /usr/src/app

RUN npm install pm2 -g

COPY package*.json ./

RUN npm ci --only=production

COPY . .

EXPOSE 5006

CMD ["pm2-runtime", "start", "ecosystem.config.js"]
