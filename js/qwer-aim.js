// 피지컬 에임 + QWER 반응속도 테스트 게임 모듈
class QWERAimGame {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.isRunning = false;
        this.isPaused = false;

        // 게임 설정
        this.mode = 'time30'; // time30, time60, survival
        this.difficulty = 'normal'; // easy, normal, hard, pro
        this.timeRemaining = 30;
        this.lives = 3;

        // 게임 상태
        this.targets = [];
        this.particles = [];
        this.floatingTexts = [];
        this.mousePos = { x: -100, y: -100 };
        this.hoveredTarget = null;

        // 스탯
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.hits = 0;
        this.misses = 0;
        this.totalReactionTime = 0;
        this.recordedReactions = [];

        // 애니메이션 및 타이머 루프
        this.animFrameId = null;
        this.lastSpawnTime = 0;
        this.gameTimerId = null;

        // 키 정의
        this.keys = ['Q', 'W', 'E', 'R'];
        this.keyColors = {
            'Q': { main: '#00f0ff', glow: 'rgba(0, 240, 255, 0.6)', bg: 'rgba(0, 240, 255, 0.15)' },
            'W': { main: '#00ff88', glow: 'rgba(0, 255, 136, 0.6)', bg: 'rgba(0, 255, 136, 0.15)' },
            'E': { main: '#ffd700', glow: 'rgba(255, 215, 0, 0.6)', bg: 'rgba(255, 215, 0, 0.15)' },
            'R': { main: '#ff2a5f', glow: 'rgba(255, 42, 95, 0.7)', bg: 'rgba(255, 42, 95, 0.2)' }
        };

        // 난이도별 프리셋
        this.diffPresets = {
            easy: { radius: 36, lifespan: 1800, spawnInterval: 900, maxTargets: 2 },
            normal: { radius: 30, lifespan: 1300, spawnInterval: 700, maxTargets: 3 },
            hard: { radius: 24, lifespan: 950, spawnInterval: 500, maxTargets: 4 },
            pro: { radius: 20, lifespan: 700, spawnInterval: 400, maxTargets: 5 }
        };
    }

    init(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.resize();

        window.addEventListener('resize', () => this.resize());
        this.bindEvents();
    }

    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = Math.max(500, rect.height || 550);
    }

    bindEvents() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mousePos.x = e.clientX - rect.left;
            this.mousePos.y = e.clientY - rect.top;
            this.checkHover();
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.mousePos = { x: -100, y: -100 };
            this.hoveredTarget = null;
        });

        // 전역 키보드 입력 감지 (Q, W, E, R)
        window.addEventListener('keydown', (e) => {
            if (!this.isRunning || this.isPaused) return;

            const pressedKey = e.key.toUpperCase();
            if (this.keys.includes(pressedKey)) {
                e.preventDefault();
                this.handleKeyPress(pressedKey);
            }
        });
    }

    checkHover() {
        this.hoveredTarget = null;
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const t = this.targets[i];
            const dist = Math.hypot(this.mousePos.x - t.x, this.mousePos.y - t.y);
            if (dist <= t.radius) {
                this.hoveredTarget = t;
                break;
            }
        }
    }

    handleKeyPress(key) {
        if (!this.hoveredTarget) {
            // 표적이 아닌 엉뚱한 곳에서 키를 누름 = MISS
            this.registerMiss(this.mousePos.x, this.mousePos.y, 'MISS! (공허 클릭)');
            return;
        }

        const target = this.hoveredTarget;
        if (target.key === key) {
            // 올바른 키 누름 = HIT!
            const reactionTime = Math.round(performance.now() - target.createdAt);
            this.registerHit(target, reactionTime);
            // 해당 타겟 제거
            this.targets = this.targets.filter(t => t.id !== target.id);
            this.hoveredTarget = null;
        } else {
            // 마우스는 올렸으나 잘못된 키를 누름 (예: Q 표적에 R 누름)
            this.registerMiss(target.x, target.y, `WRONG KEY! (${key})`);
            target.shake = 10;
        }
    }

    registerHit(target, reactionTime) {
        this.hits++;
        this.combo++;
        if (this.combo > this.maxCombo) {
            this.maxCombo = this.combo;
        }

        this.recordedReactions.push(reactionTime);
        this.totalReactionTime += reactionTime;

        // 반응 속도에 따른 랭크 및 점수 계산
        let baseScore = 100;
        let rating = 'GOOD';
        let ratingColor = '#00f0ff';

        if (reactionTime < 240) {
            baseScore = 300;
            rating = 'PERFECT!';
            ratingColor = '#ffea00';
        } else if (reactionTime < 380) {
            baseScore = 200;
            rating = 'GREAT!';
            ratingColor = '#00ff88';
        } else if (reactionTime < 550) {
            baseScore = 140;
            rating = 'GOOD';
            ratingColor = '#00f0ff';
        } else {
            baseScore = 80;
            rating = 'SLOW';
            ratingColor = '#aaa';
        }

        // 콤보 보너스 (최대 3배)
        const comboMultiplier = 1 + Math.min(this.combo * 0.05, 2.0);
        const gainedScore = Math.round(baseScore * comboMultiplier);
        this.score += gainedScore;

        // 효과음
        if (window.soundFX) {
            window.soundFX.playHit(target.key, this.combo);
        }

        // 플로팅 텍스트 팝업
        this.floatingTexts.push({
            x: target.x,
            y: target.y - 15,
            text: `${rating} +${gainedScore} (${reactionTime}ms)`,
            color: ratingColor,
            alpha: 1.0,
            vy: -1.4,
            createdAt: performance.now()
        });

        // 파티클 생성
        this.createExplosion(target.x, target.y, target.colorInfo.main);

        this.updateHUD();
    }

    registerMiss(x, y, reason = 'MISS!') {
        this.misses++;
        this.combo = 0;

        if (window.soundFX) {
            window.soundFX.playMiss();
        }

        this.floatingTexts.push({
            x: Math.max(40, Math.min(this.canvas.width - 40, x)),
            y: Math.max(40, Math.min(this.canvas.height - 40, y)),
            text: reason,
            color: '#ff2a5f',
            alpha: 1.0,
            vy: -1.0,
            createdAt: performance.now()
        });

        if (this.mode === 'survival') {
            this.lives--;
            if (this.lives <= 0) {
                this.endGame();
                return;
            }
        }

        this.updateHUD();
    }

    createExplosion(x, y, color) {
        const count = 18;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + (Math.random() * 0.4);
            const speed = 2.5 + Math.random() * 4.5;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 2 + Math.random() * 3,
                color,
                alpha: 1.0,
                friction: 0.94,
                life: 1.0
            });
        }
    }

    start(mode = 'time30', difficulty = 'normal') {
        this.mode = mode;
        this.difficulty = difficulty;
        this.resize();

        // 초기화
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.hits = 0;
        this.misses = 0;
        this.recordedReactions = [];
        this.totalReactionTime = 0;
        this.targets = [];
        this.particles = [];
        this.floatingTexts = [];
        this.lives = 3;

        if (mode === 'time30') this.timeRemaining = 30;
        else if (mode === 'time60') this.timeRemaining = 60;
        else this.timeRemaining = 0; // 서바이벌

        this.isRunning = true;
        this.isPaused = false;
        this.lastSpawnTime = performance.now();

        if (window.soundFX) window.soundFX.playBeep(true);

        this.updateHUD();

        // 타이머 시작
        if (this.gameTimerId) clearInterval(this.gameTimerId);
        this.gameTimerId = setInterval(() => {
            if (!this.isRunning || this.isPaused) return;

            if (this.mode === 'time30' || this.mode === 'time60') {
                this.timeRemaining--;
                if (this.timeRemaining <= 0) {
                    this.endGame();
                }
            } else {
                // 서바이벌: 경과 시간 카운트업
                this.timeRemaining++;
            }
            this.updateHUD();
        }, 1000);

        // 첫 타깃들 즉시 생성
        const preset = this.diffPresets[this.difficulty];
        for (let i = 0; i < Math.min(2, preset.maxTargets); i++) {
            this.spawnTarget();
        }

        // 루프 구동
        if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
        this.loop();
    }

    spawnTarget() {
        const preset = this.diffPresets[this.difficulty];
        if (this.targets.length >= preset.maxTargets) return;

        const margin = preset.radius + 25;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // 다른 타깃과 너무 겹치지 않는 위치 찾기
        let x = 0, y = 0, attempts = 0;
        let valid = false;
        while (!valid && attempts < 15) {
            attempts++;
            x = margin + Math.random() * (w - margin * 2);
            y = margin + Math.random() * (h - margin * 2);
            valid = true;
            for (const t of this.targets) {
                if (Math.hypot(t.x - x, t.y - y) < preset.radius * 2.2) {
                    valid = false;
                    break;
                }
            }
        }

        const randomKey = this.keys[Math.floor(Math.random() * this.keys.length)];
        const colorInfo = this.keyColors[randomKey];

        const target = {
            id: Math.random().toString(36).substring(2, 9),
            x,
            y,
            key: randomKey,
            colorInfo,
            radius: preset.radius,
            lifespan: preset.lifespan,
            createdAt: performance.now(),
            pulse: 0,
            shake: 0
        };

        this.targets.push(target);
    }

    loop() {
        if (!this.isRunning) return;

        const now = performance.now();
        const preset = this.diffPresets[this.difficulty];

        // 타깃 스폰 체크
        if (now - this.lastSpawnTime > preset.spawnInterval && this.targets.length < preset.maxTargets) {
            this.spawnTarget();
            this.lastSpawnTime = now;
        }

        // 업데이트 & 렌더링
        this.update(now);
        this.render();

        this.animFrameId = requestAnimationFrame(() => this.loop());
    }

    update(now) {
        const preset = this.diffPresets[this.difficulty];

        // 타깃 만료 체크
        const activeTargets = [];
        for (const t of this.targets) {
            const age = now - t.createdAt;
            if (age >= t.lifespan) {
                // 시간 초과 미스!
                this.registerMiss(t.x, t.y, 'TIMEOUT!');
            } else {
                activeTargets.push(t);
            }
        }
        this.targets = activeTargets;
        this.checkHover();

        // 파티클 업데이트
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= p.friction;
            p.vy *= p.friction;
            p.life -= 0.025;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // 플로팅 텍스트 업데이트
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy;
            ft.alpha -= 0.02;
            if (ft.alpha <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
    }

    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const now = performance.now();

        // 배경 지우기 & 사이버 아레나 그리드
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(0, 0, w, h);

        // 은은한 그리드 라인
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 1;
        const gridSize = 40;
        for (let x = 0; x < w; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // 마우스 조준선 (미니멀 가이드라인)
        if (this.mousePos.x > 0 && this.mousePos.y > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(this.mousePos.x, 0);
            ctx.lineTo(this.mousePos.x, h);
            ctx.moveTo(0, this.mousePos.y);
            ctx.lineTo(w, this.mousePos.y);
            ctx.stroke();
            ctx.restore();
        }

        // 타깃 렌더링
        for (const t of this.targets) {
            this.renderTarget(t, now);
        }

        // 파티클 렌더링
        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 8;
            ctx.shadowColor = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 플로팅 텍스트 렌더링
        for (const ft of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.alpha);
            ctx.fillStyle = ft.color;
            ctx.font = 'bold 15px "Pretendard", "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.shadowColor = ft.color;
            ctx.shadowBlur = 8;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }

        // 마우스 크로스헤어
        this.renderCrosshair();
    }

    renderTarget(t, now) {
        const ctx = this.ctx;
        const age = now - t.createdAt;
        const progress = Math.max(0, Math.min(1, 1 - (age / t.lifespan)));
        const isHovered = (this.hoveredTarget && this.hoveredTarget.id === t.id);

        let renderX = t.x;
        let renderY = t.y;
        if (t.shake > 0) {
            renderX += (Math.random() - 0.5) * t.shake;
            renderY += (Math.random() - 0.5) * t.shake;
            t.shake *= 0.85;
            if (t.shake < 0.5) t.shake = 0;
        }

        ctx.save();
        ctx.translate(renderX, renderY);

        // 호버 시 확대 및 네온 펄스
        const scale = isHovered ? 1.15 : 1.0;
        ctx.scale(scale, scale);

        // 외부 수축 타이머 링 (남은 시간 표시)
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * progress));
        ctx.strokeStyle = t.colorInfo.main;
        ctx.lineWidth = 3;
        ctx.shadowColor = t.colorInfo.glow;
        ctx.shadowBlur = isHovered ? 15 : 8;
        ctx.stroke();

        // 타깃 내부 배경 원
        ctx.beginPath();
        ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? t.colorInfo.glow : t.colorInfo.bg;
        ctx.fill();
        ctx.strokeStyle = t.colorInfo.main;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.stroke();

        // 호버 시 조준 락온 십자선 마크
        if (isHovered) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            const bracketSize = t.radius + 10;
            // 4개 코너 락온 브래킷
            ctx.beginPath();
            // 좌상
            ctx.moveTo(-bracketSize, -bracketSize + 8);
            ctx.lineTo(-bracketSize, -bracketSize);
            ctx.lineTo(-bracketSize + 8, -bracketSize);
            // 우상
            ctx.moveTo(bracketSize - 8, -bracketSize);
            ctx.lineTo(bracketSize, -bracketSize);
            ctx.lineTo(bracketSize, -bracketSize + 8);
            // 좌하
            ctx.moveTo(-bracketSize, bracketSize - 8);
            ctx.lineTo(-bracketSize, bracketSize);
            ctx.lineTo(-bracketSize + 8, bracketSize);
            // 우하
            ctx.moveTo(bracketSize - 8, bracketSize);
            ctx.lineTo(bracketSize, bracketSize);
            ctx.lineTo(bracketSize, bracketSize - 8);
            ctx.stroke();
        }

        // 중앙 키 문자 (Q, W, E, R)
        ctx.font = `900 ${Math.round(t.radius * 0.95)}px "Pretendard", "Arial Black", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = t.colorInfo.main;
        ctx.shadowBlur = 10;
        ctx.fillText(t.key, 0, 1);

        ctx.restore();
    }

    renderCrosshair() {
        if (this.mousePos.x < 0 || this.mousePos.y < 0) return;
        const ctx = this.ctx;
        const isHovered = !!this.hoveredTarget;

        ctx.save();
        ctx.translate(this.mousePos.x, this.mousePos.y);

        ctx.strokeStyle = isHovered ? '#ffea00' : '#00f0ff';
        ctx.shadowColor = isHovered ? 'rgba(255, 234, 0, 0.8)' : 'rgba(0, 240, 255, 0.8)';
        ctx.shadowBlur = 6;
        ctx.lineWidth = 1.8;

        const size = isHovered ? 12 : 8;
        const gap = isHovered ? 4 : 3;

        // 십자선 4방향
        ctx.beginPath();
        // 상
        ctx.moveTo(0, -gap);
        ctx.lineTo(0, -size);
        // 하
        ctx.moveTo(0, gap);
        ctx.lineTo(0, size);
        // 좌
        ctx.moveTo(-gap, 0);
        ctx.lineTo(-size, 0);
        // 우
        ctx.moveTo(gap, 0);
        ctx.lineTo(size, 0);
        ctx.stroke();

        // 중심 점
        ctx.fillStyle = isHovered ? '#ffffff' : '#00f0ff';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    updateHUD() {
        const scoreEl = document.getElementById('qwer-hud-score');
        const comboEl = document.getElementById('qwer-hud-combo');
        const timeEl = document.getElementById('qwer-hud-time');
        const accEl = document.getElementById('qwer-hud-acc');
        const avgEl = document.getElementById('qwer-hud-avg');
        const livesEl = document.getElementById('qwer-hud-lives');

        if (scoreEl) scoreEl.textContent = this.score.toLocaleString();
        if (comboEl) comboEl.textContent = `${this.combo} COMBO`;

        if (timeEl) {
            if (this.mode === 'survival') {
                timeEl.textContent = `${this.timeRemaining}s 버팀`;
            } else {
                timeEl.textContent = `${this.timeRemaining}s`;
            }
        }

        const totalAttempts = this.hits + this.misses;
        const acc = totalAttempts > 0 ? Math.round((this.hits / totalAttempts) * 100) : 100;
        if (accEl) accEl.textContent = `${acc}%`;

        const avgReaction = this.hits > 0 ? Math.round(this.totalReactionTime / this.hits) : 0;
        if (avgEl) avgEl.textContent = `${avgReaction}ms`;

        if (livesEl) {
            if (this.mode === 'survival') {
                livesEl.style.display = 'inline-block';
                livesEl.textContent = '❤️'.repeat(Math.max(0, this.lives));
            } else {
                livesEl.style.display = 'none';
            }
        }
    }

    endGame() {
        this.isRunning = false;
        if (this.gameTimerId) clearInterval(this.gameTimerId);
        if (this.animFrameId) cancelAnimationFrame(this.animFrameId);

        if (window.soundFX) window.soundFX.playFanfare();

        // 모달 및 결과창 호출
        this.showResultModal();
    }

    showResultModal() {
        const totalAttempts = this.hits + this.misses;
        const acc = totalAttempts > 0 ? Math.round((this.hits / totalAttempts) * 100) : 0;
        const avgReaction = this.hits > 0 ? Math.round(this.totalReactionTime / this.hits) : 0;

        // 티어 판정 로직
        const tier = this.calculateTier(this.score, acc, avgReaction);

        const modal = document.getElementById('qwer-result-modal');
        if (!modal) return;

        document.getElementById('res-tier-badge').textContent = tier.badge;
        document.getElementById('res-tier-name').textContent = tier.name;
        document.getElementById('res-tier-name').style.color = tier.color;
        document.getElementById('res-tier-desc').textContent = tier.desc;

        document.getElementById('res-final-score').textContent = this.score.toLocaleString();
        document.getElementById('res-accuracy').textContent = `${acc}%`;
        document.getElementById('res-avg-time').textContent = `${avgReaction}ms`;
        document.getElementById('res-max-combo').textContent = `${this.maxCombo}연속`;
        document.getElementById('res-hits').textContent = `${this.hits}회`;

        // 최고 기록 로컬스토리지 저장
        const highKey = `qwer_high_${this.mode}_${this.difficulty}`;
        const prevHigh = parseInt(localStorage.getItem(highKey) || '0', 10);
        const isNewRecord = this.score > prevHigh;
        if (isNewRecord) {
            localStorage.setItem(highKey, this.score.toString());
        }

        const recordEl = document.getElementById('res-high-record');
        if (recordEl) {
            recordEl.textContent = isNewRecord
                ? `🔥 새로운 최고 기록 달성! (이전: ${prevHigh.toLocaleString()})`
                : `개인 최고 기록: ${prevHigh.toLocaleString()}점`;
        }

        modal.classList.add('active');
    }

    calculateTier(score, acc, avg) {
        if (score >= 9000 && acc >= 92 && avg <= 250) {
            return { badge: '👑', name: '챌린저 (Challenger)', color: '#00f0ff', desc: '초인적인 동체시력과 반응속도! 프로게이머 수준의 피지컬입니다.' };
        } else if (score >= 6500 && acc >= 88 && avg <= 320) {
            return { badge: '💎', name: '다이아몬드 (Diamond)', color: '#7000ff', desc: '상위 1%의 날카로운 에임 서칭과 침착한 손놀림!' };
        } else if (score >= 4500 && acc >= 80 && avg <= 400) {
            return { badge: '🏆', name: '플래티넘 (Platinum)', color: '#00ff88', desc: '안정적인 표적 추적과 정확한 QWER 스킬 연계가 돋보입니다.' };
        } else if (score >= 2800 && acc >= 70) {
            return { badge: '🥇', name: '골드 (Gold)', color: '#ffea00', desc: '준수한 피지컬! 조금만 더 훈련하면 상위 랭커로 도약 가능합니다.' };
        } else if (score >= 1500) {
            return { badge: '🥈', name: '실버 (Silver)', color: '#c0c0c0', desc: '표적을 찾는 속도와 침착한 키 입력을 연습해보세요.' };
        } else {
            return { badge: '🥉', name: '브론즈 (Bronze)', color: '#cd7f32', desc: '뇌와 손가락의 싱크를 맞추는 워밍업 단계입니다. 다시 도전!' };
        }
    }
}

window.qwerAimGame = new QWERAimGame();
