FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
FROM nginx:alpine
ENV RAILWAY_GIT_COMMIT_SHA=local
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/barstock/browser /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]