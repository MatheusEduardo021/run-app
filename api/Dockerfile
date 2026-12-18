# Imagem da API para hospedagem (Render). Compila em Linux e roda numa imagem enxuta.
#
#   docker build -t pace-api api
#   docker run -p 3000:3000 -e JWT_SECRET=... pace-api

FROM rust:1-bookworm AS build
RUN apt-get update \
    && apt-get install -y --no-install-recommends pkg-config libssl-dev \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN cargo build --release --locked

FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libssl3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 pace
COPY --from=build /app/target/release/pace-api /usr/local/bin/pace-api
USER pace
WORKDIR /home/pace
ENV RUST_LOG=pace_api=info,tower_http=info
EXPOSE 3000
CMD ["pace-api"]
