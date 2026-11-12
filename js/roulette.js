// 룰렛 돌림판 게임 모듈
class RouletteGame {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.items = [
            '치킨 🍗', '피자 🍕', '삼겹살 🥩', '햄버거 🍔', '국밥 🍲', '샐러드 🥗'
        ];
        this.colors = [
            '#ff2a5f', '#00f0ff', '#ffea00', '#00ff88', '#a855f7', '#ff8400',
            '#06b6d4', '#ec4899', '#3b82f6', '#10b981'
        ];

        this.currentAngle = 0; // 라디안
        this.isSpinning = false;
        this.spinVelocity = 0;
        this.friction = 0.985;
        this.lastTickSegment = -1;
    }

    init(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        this.render();

        window.addEventListener('resize', () => {
            this.resize();
            this.render();
        });
    }

    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        const size = Math.min(rect.width, 420);
        this.canvas.width = size;
        this.canvas.height = size;
    }

    setItems(newItems) {
        if (newItems.length >= 2) {
            this.items = newItems;
            this.render();
        }
    }

    spin() {
        if (this.isSpinning || this.items.length < 2) return;

        this.isSpinning = true;
        // 초기 회전 속도 (0.28 ~ 0.45 rad/frame)
        this.spinVelocity = 0.32 + Math.random() * 0.16;
        this.friction = 0.988 + Math.random() * 0.003; // 서서히 멈춤

        this.animateSpin();
    }

    animateSpin() {
        if (!this.isSpinning) return;

        this.currentAngle += this.spinVelocity;
        this.currentAngle %= (Math.PI * 2);

        // 핀을 지나칠 때마다 틱 소리
        const segAngle = (Math.PI * 2) / this.items.length;
        // 핀은 맨 위(12시 방향 = -Math.PI / 2)에 위치
        const pointerAngle = (Math.PI * 1.5 - this.currentAngle + Math.PI * 2) % (Math.PI * 2);
        const currentSegment = Math.floor(pointerAngle / segAngle);

        if (currentSegment !== this.lastTickSegment) {
            this.lastTickSegment = currentSegment;
            if (window.soundFX) window.soundFX.playTick();
        }

        this.spinVelocity *= this.friction;

        // 속도가 충분히 느려지면 정지 판정
        if (this.spinVelocity < 0.0018) {
            this.isSpinning = false;
            this.spinVelocity = 0;
            this.onStop(currentSegment);
        } else {
            requestAnimationFrame(() => this.animateSpin());
        }

        this.render();
    }

    onStop(winningIndex) {
        const winner = this.items[winningIndex];
        if (window.soundFX) window.soundFX.playFanfare();

        // 당첨 모달 호출
        const modal = document.getElementById('roulette-winner-modal');
        const textEl = document.getElementById('roulette-winner-text');
        if (modal && textEl) {
            textEl.textContent = winner;
            modal.classList.add('active');
        }

        // 히스토리에 기록
        const historyEl = document.getElementById('roulette-history');
        if (historyEl) {
            const li = document.createElement('li');
            li.innerHTML = `<span class="badge">당첨</span> <strong>${winner}</strong> <span class="time">${new Date().toLocaleTimeString()}</span>`;
            historyEl.prepend(li);
        }
    }

    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = (Math.min(w, h) / 2) - 15;

        ctx.clearRect(0, 0, w, h);

        const count = this.items.length;
        const sliceAngle = (Math.PI * 2) / count;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.currentAngle);

        // 1. 룰렛 부채꼴 조각 그리기
        for (let i = 0; i < count; i++) {
            const startAngle = i * sliceAngle;
            const endAngle = startAngle + sliceAngle;

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, radius, startAngle, endAngle);
            ctx.closePath();

            // 배경색
            ctx.fillStyle = this.colors[i % this.colors.length];
            ctx.fill();

            // 경계선
            ctx.strokeStyle = '#0d111b';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // 텍스트 그리기
            ctx.save();
            ctx.rotate(startAngle + sliceAngle / 2);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 15px "Pretendard", sans-serif';
            ctx.shadowColor = 'rgba(0,0,0,0.8)';
            ctx.shadowBlur = 4;

            // 텍스트 너무 길면 자르기
            let label = this.items[i];
            if (label.length > 8) label = label.substring(0, 7) + '..';

            ctx.fillText(label, radius - 20, 5);
            ctx.restore();
        }

        // 바깥 테두리 링
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#273147';
        ctx.lineWidth = 8;
        ctx.stroke();

        ctx.restore();

        // 2. 중앙 장식 허브 캡
        ctx.save();
        ctx.translate(cx, cy);

        // 외부 링
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fillStyle = '#161d2d';
        ctx.fill();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(0, 240, 255, 0.5)';
        ctx.shadowBlur = 8;
        ctx.stroke();

        // 내부 점
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();
        ctx.restore();

        // 3. 상단 포인터 (12시 방향 화살표)
        ctx.save();
        ctx.translate(cx, 10);

        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.lineTo(-12, -4);
        ctx.lineTo(12, -4);
        ctx.closePath();

        ctx.fillStyle = '#ff2a5f';
        ctx.shadowColor = 'rgba(255, 42, 95, 0.8)';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }
}

window.rouletteGame = new RouletteGame();
