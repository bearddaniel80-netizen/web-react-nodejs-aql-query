# syntax=docker/dockerfile:1.7
# ---------- deps ----------
FROM python:3.12-slim AS deps

WORKDIR /build

RUN --mount=type=cache,target=/root/.cache/pip \
    pip install \
    --prefix=/install \
    build rich typer

# ---------- Common Git Stage ----------
FROM deps AS git-base

RUN --mount=type=cache,target=/var/cache/apt \
    apt-get update && \
    apt-get install -y git

# ---------- aegis link ----------
FROM git-base AS link

COPY --from=deps /install /usr/local

RUN git clone --depth=1 https://github.com/bearddaniel80-netizen/aegis-link.git

WORKDIR aegis-link/src

RUN python -m build

RUN mv dist/*.whl /tmp/

# ------------ aql -----------------
FROM git-base AS aql

COPY --from=deps /install /usr/local

WORKDIR /downloads

RUN git clone --depth=1 https://github.com/bearddaniel80-netizen/aql-public.git

WORKDIR /downloads/aql-public/src

RUN python -m build

RUN mv dist/*.whl /tmp/

WORKDIR /app

RUN cp -R /downloads/aql-public/data/* .

RUN cp /downloads/aql-public/README.md .

# ---------- build the Express API ----------
FROM node:20-bookworm-slim AS api-build
WORKDIR /src
COPY package*.json ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# ---------- Python tooling stages: keep your existing deps / link / aql / compliance
# stages unchanged from the current Dockerfile ----------

# ---------- runtime ----------
FROM python:3.12-slim-bookworm AS python

FROM node:20-bookworm-slim AS runtime

COPY --from=python /usr/local /usr/local
RUN ldconfig
RUN python3 --version && pip3 --version

RUN --mount=type=cache,target=/var/cache/apt \
    apt-get update && \
    apt-get install -y python3-venv pandoc poppler-utils

RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY --from=link /tmp/*.whl /tmp/
COPY --from=aql /tmp/*.whl /tmp/
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install /tmp/*.whl

WORKDIR /app
COPY --from=aql /app .
COPY --from=api-build /src/dist ./dist
COPY --from=api-build /src/node_modules ./node_modules
COPY package.json .

CMD ["node", "dist/server.js"]
