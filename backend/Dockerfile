FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

# pg necesita algunas dependencias de build
RUN apk add --no-cache python3 make g++
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "index.js"]