FROM node:24.13.0-bookworm-slim@sha256:4660b1ca8b28d6d1906fd644abe34b2ed81d15434d26d845ef0aced307cf4b6f

ENV DEBIAN_FRONTEND=noninteractive
ENV PATH="/root/.nub/bin:${PATH}"

RUN apt-get update -qq \
    && apt-get install -y --no-install-recommends ca-certificates curl git patch bash \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://raw.githubusercontent.com/nubjs/nub/0ae8783f1f93763c56dfc827892cfb679e8a0a77/install.sh | bash -s -- 0.8.3 \
    && nub --version

WORKDIR /workspace

RUN ["git", "clone", "https://github.com/colinhacks/zod.git", "/workspace"]
RUN git checkout b500a2ee95134f81d74da7911d7378dd2853d042 \
    && test "$(git rev-parse HEAD)" = "b500a2ee95134f81d74da7911d7378dd2853d042"

RUN nub install --frozen-lockfile \
    && nub run build
