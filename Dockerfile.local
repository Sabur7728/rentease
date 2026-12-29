FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm install --prefix server && npm install --prefix client && npm run build --prefix client
ENV PORT=5050
EXPOSE 5050
WORKDIR /app/server
CMD ["node","server.js"]
