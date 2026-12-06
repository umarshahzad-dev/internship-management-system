FROM node:22-bookworm-slim

ARG TYPST_VERSION=0.15.1
# Install system dependencies for Typst CLI and Argon2 native build
RUN apt-get update && apt-get install -y --no-install-recommends curl xz-utils ca-certificates python3 make g++ && \
    ARCH="$(dpkg --print-architecture)" && \
    case "$ARCH" in \
      amd64) TYPST_TARGET="x86_64-unknown-linux-musl"; TYPST_SHA256="a6d077d0a95eed5a2eba715b2dae06be954f624ccbf85758a03f389ded33118c" ;; \
      arm64) TYPST_TARGET="aarch64-unknown-linux-musl"; TYPST_SHA256="5aa8d74a3d906e60ea12a66ac2f37f8eef1b14cbad7182a745e393a10c23dcee" ;; \
      *) echo "Unsupported architecture: $ARCH" >&2; exit 1 ;; \
    esac && \
    curl -fsSL "https://github.com/typst/typst/releases/download/v${TYPST_VERSION}/typst-${TYPST_TARGET}.tar.xz" -o /tmp/typst.tar.xz && \
    echo "${TYPST_SHA256}  /tmp/typst.tar.xz" | sha256sum -c - && \
    tar -xJf /tmp/typst.tar.xz --strip-components=1 -C /usr/local/bin && \
    rm -f /tmp/typst.tar.xz && \
    apt-get purge -y curl xz-utils && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --legacy-peer-deps

COPY . .

EXPOSE 3000

CMD ["npm", "run", "start:dev"]