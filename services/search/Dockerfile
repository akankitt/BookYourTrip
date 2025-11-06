FROM node:20-alpine

WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Clean install with package-lock.json
RUN npm ci --only=production

COPY . .

EXPOSE 5005

CMD ["node", "index.js"]
