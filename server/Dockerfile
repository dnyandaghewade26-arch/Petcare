FROM public.ecr.aws/docker/library/node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.js ./
ENV NODE_ENV=production
ENV PORT=5009
EXPOSE 5009
USER node
CMD ["npm","start"]
