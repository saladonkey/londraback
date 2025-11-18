FROM node:22 AS build
WORKDIR /home/node/app

COPY package*.json ./

RUN apt-get update && apt-get install -y \
    pkg-config \
    libpango1.0-dev \
    libcairo2-dev

RUN npm ci --prefer-offline --progress=false --no-audit

COPY . .

RUN npm run build

FROM node:22 AS prod-deps
WORKDIR /home/node/app
COPY package*.json ./
RUN apt-get update && apt-get install -y \
    pkg-config \
    libpango1.0-dev \
    libcairo2-dev

RUN npm ci --omit=dev --prefer-offline --progress=false --no-audit

FROM node:22 AS production
WORKDIR /home/node/app
RUN chown -R node:node /home/node/app

RUN apt update && apt install -y wget tzdata
RUN wget https://github.com/wkhtmltopdf/packaging/releases/download/0.12.6.1-3/wkhtmltox_0.12.6.1-3.bookworm_amd64.deb && \
    apt install -y ./wkhtmltox_0.12.6.1-3.bookworm_amd64.deb && \
    rm ./wkhtmltox_0.12.6.1-3.bookworm_amd64.deb

COPY --chown=node:node resources/fonts/font-varta.tar.gz .
RUN mkdir -p /usr/share/fonts/varta && \
    tar -xzf font-varta.tar.gz -C /usr/share/fonts/varta && \
    fc-cache -fv && \
    rm font-varta.tar.gz

COPY --from=prod-deps --chown=node:node /home/node/app/node_modules ./node_modules
COPY --from=build --chown=node:node /home/node/app/dist ./dist

COPY --chown=node:node src/templates ./src/templates
COPY --chown=node:node public ./public

ARG CI_COMMIT_SHORT_SHA
ARG CI_COMMIT_MESSAGE
ARG CI_COMMIT_REF_NAME
ENV CI_COMMIT_SHORT_SHA=${CI_COMMIT_SHORT_SHA} \
    CI_COMMIT_MESSAGE=${CI_COMMIT_MESSAGE} \
    CI_COMMIT_REF_NAME=${CI_COMMIT_REF_NAME}

USER node
EXPOSE 3000
CMD ["node", "dist/src/main"]
