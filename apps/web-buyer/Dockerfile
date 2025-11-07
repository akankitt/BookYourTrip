FROM node:20-alpine AS build

WORKDIR /app

# Accept build arguments
ARG VITE_API_GATEWAY_URL
ARG VITE_STRIPE_PUBLISHABLE_KEY

# Set them as environment variables for the build process
ENV VITE_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
