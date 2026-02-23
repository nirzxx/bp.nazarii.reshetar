FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install && npm install multer

COPY . .
RUN mkdir -p /app/uploads

EXPOSE 4000

CMD ["npm", "run", "start"]
