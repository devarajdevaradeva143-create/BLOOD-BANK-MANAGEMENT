# AWS ECS deployment — Blood Bank API (templates only)

Live AWS provisioning (VPC, ECS cluster, ALB, ElastiCache, Atlas) is **out of
scope** — an operator applies these templates via the console/CLI later. This
repo ships code + templates only.

## Build → push ECR

```
cd Backend
aws ecr get-login-password --region <REGION> | docker login --username AWS --password-stdin <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com
aws ecr create-repository --repository-name blood-bank-api --region <REGION>
docker build -t <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com/blood-bank-api:latest .
docker push <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com/blood-bank-api:latest
```

Update `<TAG>` in `deploy/aws/task-definition.json` to the pushed image tag.

## Register task definition

```
aws ecs register-task-definition --cli-input-json file://deploy/aws/task-definition.json --region <REGION>
```

## ECS service + ALB

1. Create an ECS cluster (Fargate) in `<REGION>`.
2. Create an Application Load Balancer with a target group on port 5000.
3. Target group health check: `GET /healthz`, expect 200, interval 30s, timeout 3s,
   healthy threshold 2, unhealthy threshold 3.
4. Create an ECS service (Fargate) using the registered task definition, attached
   to the ALB target group. Set `TRUST_PROXY=1` (already in the template) so
   `req.ip` is the client IP behind the ALB.
5. Desired count = N tasks (scale N to absorb the target burst; each task has its
   own in-process queue + connection pool).

## Secrets (SSM / Secrets Manager)

The task definition references SSM parameters as placeholders. Create them before
running the service:

```
/ecs/blood-bank-api  (awslogs group)
bloodbank/mongo-uri           MongoDB Atlas connection string
bloodbank/redis-url           ElastiCache primary endpoint (leave empty for in-memory)
bloodbank/jwt-access-secret   openssl rand -base64 64
bloodbank/jwt-refresh-secret  openssl rand -base64 64
bloodbank/pin-pepper          optional PIN pepper
bloodbank/cors-origins        ALB / CloudFront / frontend domain(s), comma-separated
```

## Autoscaling

Configure Application Auto Scaling on the ECS service:
- metric: `CPUUtilization` or `ALB RequestCountPerTarget`
- target: 70% CPU / 1000 req per target
- min capacity: 2, max: N

## Notes

- `vercel.json` is intentionally unchanged — Vercel is demo-only; prod is AWS Docker.
- `/healthz` returns 503 while MongoDB is not ready, so the ALB drains unhealthy
  tasks. Keep a liveness path distinct from readiness if you need to avoid drain
  during brief DB blips (future work).
- `REDIS_URL` empty → in-memory rate limit/cache/queue per instance. Set it to the
  ElastiCache endpoint for shared counters across tasks.
