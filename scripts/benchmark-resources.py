#!/usr/bin/env python3
"""
AISpeakingPlus — 5-Concurrent-User Resource & Latency Benchmark (Python 3 stdlib)

Measures:
  1. Idle server baseline (RAM, Swap, CPU, docker stats, 9router RSS)
  2. Sustained concurrent user load against React web + Ktor API + 9Router TTS
  3. Peak server resource consumption during load
  4. PASS/FAIL verdict against a 2 vCore / 2 GB RAM + 2 GB Swap budget

Usage:
  python3 scripts/benchmark-resources.py
  python3 scripts/benchmark-resources.py --users 5 --duration 30
  python3 scripts/benchmark-resources.py --skip-ssh
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import math
import statistics
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Any


SAMPLE_CMD = r"""
free -m | awk '/^Mem:/ {printf "MEM %s %s %s\n", $2, $3, $7} /^Swap:/ {printf "SWAP %s %s\n", $2, $3}'
awk '/^cpu / {u=$2+$4; t=$2+$3+$4+$5+$6+$7+$8; printf "CPU %d %d\n", u, t}' /proc/stat
docker stats --no-stream --format 'DOCKER {{.Name}} {{.CPUPerc}} {{.MemUsage}}' 2>/dev/null || true
ps -eo rss,pcpu,comm,args --no-headers | grep -iE '9router|next-server|gradium-tts-proxy|20128' | grep -v grep | awk '{rss+=$1; cpu+=$2} END {if (NR>0) printf "ROUTER %.1f %.1f\n", rss/1024, cpu}'
""".strip()

TTS_PHRASES = [
    "Good morning! I would like to order a hot cappuccino please.",
    "Could you tell me the way to the nearest subway station?",
    "I am practicing my English pronunciation for a job interview.",
    "What kind of movies do you enjoy watching on the weekend?",
    "The weather looks wonderful today, let us walk in the park.",
    "Thank you very much for helping me with this grammar question.",
    "How long does it take to travel from Tehran to Isfahan by train?",
    "I usually wake up early and read the news with my breakfast.",
    "Can we reschedule our meeting to Thursday afternoon instead?",
    "Learning a new language takes patience and daily speaking practice.",
]


@dataclass
class Sample:
    ts: float
    mem_total_mb: int = 0
    mem_used_mb: int = 0
    mem_avail_mb: int = 0
    swap_total_mb: int = 0
    swap_used_mb: int = 0
    cpu_used: int = 0
    cpu_total: int = 0
    cpu_pct: float = 0.0
    router_rss_mb: float = 0.0
    router_cpu_pct: float = 0.0
    containers: dict[str, tuple[float, float]] = field(default_factory=dict)  # name -> (mem_mb, cpu_pct)


def parse_mem_to_mb(raw: str) -> float:
    raw = raw.strip()
    for suffix, factor in [("GiB", 1024.0), ("GB", 1000.0), ("MiB", 1.0), ("MB", 1.0), ("KiB", 1 / 1024.0), ("KB", 1 / 1000.0), ("B", 1 / (1024.0 * 1024.0))]:
        if raw.endswith(suffix):
            try:
                return float(raw[: -len(suffix)].strip()) * factor
            except ValueError:
                return 0.0
    return 0.0


def collect_sample(ssh_host: str, prev_cpu: tuple[int, int] | None = None) -> Sample | None:
    try:
        proc = subprocess.run(
            ["ssh", "-o", "ConnectTimeout=8", "-o", "BatchMode=yes", ssh_host, SAMPLE_CMD],
            capture_output=True,
            text=True,
            timeout=15,
        )
        if proc.returncode != 0:
            return None
    except Exception:
        return None

    s = Sample(ts=time.time())
    for line in proc.stdout.splitlines():
        parts = line.split()
        if not parts:
            continue
        if parts[0] == "MEM" and len(parts) >= 4:
            s.mem_total_mb = int(parts[1])
            s.mem_used_mb = int(parts[2])
            s.mem_avail_mb = int(parts[3])
        elif parts[0] == "SWAP" and len(parts) >= 3:
            s.swap_total_mb = int(parts[1])
            s.swap_used_mb = int(parts[2])
        elif parts[0] == "CPU" and len(parts) >= 3:
            s.cpu_used = int(parts[1])
            s.cpu_total = int(parts[2])
            if prev_cpu and s.cpu_total > prev_cpu[1]:
                s.cpu_pct = 100.0 * (s.cpu_used - prev_cpu[0]) / (s.cpu_total - prev_cpu[1])
        elif parts[0] == "DOCKER" and len(parts) >= 4:
            name = parts[1]
            cpu_str = parts[2].rstrip("%")
            mem_used_str = parts[3]
            try:
                cpu_val = float(cpu_str)
            except ValueError:
                cpu_val = 0.0
            s.containers[name] = (parse_mem_to_mb(mem_used_str), cpu_val)
        elif parts[0] == "ROUTER" and len(parts) >= 3:
            try:
                s.router_rss_mb = float(parts[1])
                s.router_cpu_pct = float(parts[2])
            except ValueError:
                pass
    return s


def http_request(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    payload: dict[str, Any] | None = None,
    timeout: float = 20.0,
) -> tuple[int, float, bytes]:
    hdrs = dict(headers or {})
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        hdrs.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read()
            return resp.status, (time.perf_counter() - t0) * 1000.0, body
    except urllib.error.HTTPError as e:
        body = e.read() if e.fp else b""
        return e.code, (time.perf_counter() - t0) * 1000.0, body
    except Exception:
        return 0, (time.perf_counter() - t0) * 1000.0, b""


def extract_token(body: bytes) -> str | None:
    try:
        obj = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    for candidate in (obj, obj.get("data") if isinstance(obj, dict) else None):
        if isinstance(candidate, dict):
            for key in ("accessToken", "token", "jwt"):
                val = candidate.get(key)
                if isinstance(val, str) and len(val) > 20:
                    return val
    return None


def authenticate(base_url: str, mobile: str, otp: str) -> str | None:
    http_request(f"{base_url}/api/v2/auth/otp/send", method="POST", payload={"mobile": mobile})
    status, _, body = http_request(
        f"{base_url}/api/v2/auth/otp/verify",
        method="POST",
        payload={"mobile": mobile, "otpCode": otp},
    )
    if 200 <= status < 300:
        return extract_token(body)
    print(f"[warn] Auth failed with HTTP {status}: {body[:200]!r}")
    return None


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = min(len(s) - 1, max(0, math.ceil((p / 100.0) * len(s)) - 1))
    return s[idx]


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark AISpeakingPlus concurrency and RAM/CPU usage.")
    parser.add_argument("--base-url", default="https://staging.aispeaking.ir", help="Target base URL")
    parser.add_argument("--ssh-host", default="ubuntu@185.239.0.230", help="SSH host for resource sampling")
    parser.add_argument("--users", type=int, default=5, help="Concurrent virtual users")
    parser.add_argument("--duration", type=int, default=25, help="Sustained load duration in seconds")
    parser.add_argument("--mobile", default="09152413498", help="Test bypass mobile number")
    parser.add_argument("--otp", default="87799", help="Test bypass OTP code")
    parser.add_argument("--skip-ssh", action="store_true", help="Skip SSH resource sampling")
    parser.add_argument("--unique-tts", action="store_true", help="Append run tag to TTS phrases to bypass cache")
    args = parser.parse_args()

    base_url = args.base_url.rstrip("/")
    print(f"=== AISpeakingPlus Benchmark ===")
    print(f"Target: {base_url} | Users: {args.users} | Duration: {args.duration}s")

    baseline: Sample | None = None
    if not args.skip_ssh:
        print(f"\n[1/4] Collecting idle baseline from {args.ssh_host}...")
        baseline = collect_sample(args.ssh_host)
        if baseline:
            print(
                f"  Idle RAM: {baseline.mem_used_mb}/{baseline.mem_total_mb} MB "
                f"(avail {baseline.mem_avail_mb} MB) | Swap: {baseline.swap_used_mb}/{baseline.swap_total_mb} MB "
                f"| 9router RSS: {baseline.router_rss_mb:.1f} MB"
            )
            for name, (mem_mb, cpu_pct) in sorted(baseline.containers.items()):
                print(f"  Container {name}: {mem_mb:.1f} MB | CPU {cpu_pct:.1f}%")
        else:
            print("  [warn] Could not collect SSH baseline; continuing HTTP load test only.")

    print("\n[2/4] Authenticating test bypass account...")
    token = authenticate(base_url, args.mobile, args.otp)
    auth_headers = {"Authorization": f"Bearer {token}"} if token else {}
    print(f"  Auth token: {'OK' if token else 'UNAVAILABLE (guest/public endpoints only)'}")

    stop_sampling = threading.Event()
    samples: list[Sample] = []

    def sampler_loop() -> None:
        prev_cpu = (baseline.cpu_used, baseline.cpu_total) if baseline else None
        while not stop_sampling.is_set():
            s = collect_sample(args.ssh_host, prev_cpu)
            if s:
                samples.append(s)
                prev_cpu = (s.cpu_used, s.cpu_total)
            stop_sampling.wait(2.0)

    sampler_thread = None
    if not args.skip_ssh and baseline is not None:
        sampler_thread = threading.Thread(target=sampler_loop, daemon=True)
        sampler_thread.start()

    print(f"\n[3/4] Running {args.users} concurrent users for {args.duration}s...")
    run_tag = str(int(time.time()))
    results: dict[str, list[tuple[int, float]]] = {}
    results_lock = threading.Lock()
    deadline = time.time() + args.duration

    def record(label: str, status: int, ms: float) -> None:
        with results_lock:
            results.setdefault(label, []).append((status, ms))

    def user_worker(worker_id: int) -> None:
        step = 0
        while time.time() < deadline:
            # 1. React Web SPA shell
            st, ms, _ = http_request(f"{base_url}/app/", timeout=15.0)
            record("GET /app/", st, ms)

            # 2. Health endpoint
            st, ms, _ = http_request(f"{base_url}/api/health", timeout=10.0)
            record("GET /api/health", st, ms)

            # 3. Authenticated endpoints
            if auth_headers:
                for path in ("/api/v2/stages", "/api/v2/user/profile", "/api/v2/leaderboard"):
                    st, ms, _ = http_request(f"{base_url}{path}", headers=auth_headers, timeout=15.0)
                    record(f"GET {path}", st, ms)

            # 4. TTS synthesize (every other iteration so we don't spam 9Router unfairly)
            if step % 2 == 0:
                phrase = TTS_PHRASES[(worker_id + step) % len(TTS_PHRASES)]
                if args.unique_tts:
                    phrase = f"{phrase} Test {run_tag} user {worker_id} step {step}."
                st, ms, _ = http_request(
                    f"{base_url}/api/v2/tts/synthesize",
                    method="POST",
                    headers=auth_headers,
                    payload={"text": phrase, "voiceId": 3 if worker_id % 2 == 0 else 11, "speed": 1.0},
                    timeout=25.0,
                )
                record("POST /api/v2/tts/synthesize", st, ms)

            step += 1
            time.sleep(0.5)

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.users) as ex:
        futs = [ex.submit(user_worker, i) for i in range(args.users)]
        for f in futs:
            f.result()

    stop_sampling.set()
    if sampler_thread:
        sampler_thread.join(timeout=5.0)

    print("\n[4/4] Results Summary")
    print("-" * 76)
    print(f"{'Endpoint':<30} {'Reqs':>5} {'OK%':>6} {'p50ms':>7} {'p95ms':>7} {'maxms':>7}")
    print("-" * 76)
    total_reqs = 0
    total_ok = 0
    for label in sorted(results.keys()):
        entries = results[label]
        ok_entries = [ms for st, ms in entries if 200 <= st < 400]
        all_ms = [ms for _, ms in entries]
        total_reqs += len(entries)
        total_ok += len(ok_entries)
        ok_pct = (100.0 * len(ok_entries) / len(entries)) if entries else 0.0
        print(
            f"{label:<30} {len(entries):>5} {ok_pct:>5.1f}% "
            f"{statistics.median(all_ms):>7.0f} {percentile(all_ms, 95):>7.0f} {max(all_ms):>7.0f}"
        )
    print("-" * 76)
    print(f"Total requests: {total_reqs} | Overall OK: {(100.0 * total_ok / total_reqs) if total_reqs else 0.0:.1f}%")

    if samples:
        peak_mem = max(s.mem_used_mb for s in samples)
        peak_swap = max(s.swap_used_mb for s in samples)
        peak_cpu = max(s.cpu_pct for s in samples)
        peak_router = max(s.router_rss_mb for s in samples)
        print("\nServer Resource Profile (Idle -> Peak):")
        if baseline:
            print(f"  Total RAM used : {baseline.mem_used_mb} MB -> {peak_mem} MB (host total: {baseline.mem_total_mb} MB)")
            print(f"  Swap used      : {baseline.swap_used_mb} MB -> {peak_swap} MB (swap total: {baseline.swap_total_mb} MB)")
            print(f"  9router RSS    : {baseline.router_rss_mb:.1f} MB -> {peak_router:.1f} MB")
        print(f"  Host CPU peak  : {peak_cpu:.1f}%")
        all_names = sorted({n for s in samples for n in s.containers})
        for name in all_names:
            idle_m = baseline.containers.get(name, (0.0, 0.0))[0] if baseline else 0.0
            peak_m = max(s.containers.get(name, (0.0, 0.0))[0] for s in samples)
            peak_c = max(s.containers.get(name, (0.0, 0.0))[1] for s in samples)
            print(f"  {name:<16}: {idle_m:.1f} MB -> {peak_m:.1f} MB | peak CPU {peak_c:.1f}%")

        # Budget evaluation for 2 GB RAM (2048 MB) + Swap
        print("\n2 vCore / 2 GB RAM + Swap Verdict:")
        if peak_mem <= 1650:
            print(f"  [PASS] Peak RAM ({peak_mem} MB) fits comfortably inside 2048 MB with headroom.")
        elif peak_mem <= 2048:
            print(f"  [WARN] Peak RAM ({peak_mem} MB) is tight for 2048 MB; Swap (2 GB) is required as safety net.")
        else:
            print(f"  [FAIL] Peak RAM ({peak_mem} MB) exceeds 2048 MB physical RAM.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
