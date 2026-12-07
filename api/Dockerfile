# Build stage
FROM golang:1.26-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./

RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -o serptrail-api ./cmd/server/main.go

FROM alpine:latest

# tzdata: "today" for the once-per-day scrape rule is computed in Asia/Kolkata
RUN apk --no-cache add ca-certificates tzdata

WORKDIR /root/

COPY --from=builder /app/serptrail-api .

EXPOSE 8081

CMD ["./serptrail-api"]
