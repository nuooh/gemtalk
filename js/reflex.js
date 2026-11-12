// 순수 신호 반응속도 (Reflex Reaction) 테스트 모듈
class ReflexTestGame {
    constructor() {
        this.container = null;
        this.state = 'waiting'; // waiting, ready, click, result, finished
        this.startTime = 0;
        this.timerTimeout = null;
        this.currentRound = 0;
        this.maxRounds = 5;
        this.scores = [];
    }

    init(containerEl) {
        this.container = containerEl;
        this.reset();
        this.container.addEventListener('mousedown', (e) => {
            // 버튼 클릭 등은 제외
            if (e.target.closest('button')) return;
            this.handleClick();
        });
    }

    reset() {
        this.state = 'waiting';
        this.currentRound = 0;
        this.scores = [];
        if (this.timerTimeout) clearTimeout(this.timerTimeout);
        this.render();
    }

    startRound() {
        this.state = 'ready';
        this.render();

        // 1.5초 ~ 4.5초 사이 랜덤 딜레이
        const delay = 1500 + Math.random() * 3000;
        this.timerTimeout = setTimeout(() => {
            this.state = 'click';
            this.startTime = performance.now();
            if (window.soundFX) window.soundFX.playBeep(true);
            this.render();
        }, delay);
    }

    handleClick() {
        if (this.state === 'waiting') {
            this.startRound();
        } else if (this.state === 'ready') {
            // 너무 일찍 클릭 = 부정출발!
            if (this.timerTimeout) clearTimeout(this.timerTimeout);
            this.state = 'early';
            if (window.soundFX) window.soundFX.playMiss();
            this.render();
        } else if (this.state === 'click') {
            // 반응 성공!
            const reactionMs = Math.round(performance.now() - this.startTime);
            this.scores.push(reactionMs);
            this.currentRound++;
            this.state = 'result';
            if (window.soundFX) window.soundFX.playHit('E', 1);

            if (this.currentRound >= this.maxRounds) {
                this.state = 'finished';
                if (window.soundFX) window.soundFX.playFanfare();
            }
            this.render(reactionMs);
        } else if (this.state === 'early' || this.state === 'result') {
            this.startRound();
        } else if (this.state === 'finished') {
            this.reset();
            this.startRound();
        }
    }

    render(lastScore = null) {
        if (!this.container) return;

        let bgClass = 'bg-waiting';
        let icon = '⚡';
        let title = '화면을 클릭하여 시작하세요';
        let desc = '화면이 초록색으로 바뀌는 순간, 최대한 빠르게 클릭하세요!';

        if (this.state === 'ready') {
            bgClass = 'bg-ready';
            icon = '⌛';
            title = '초록색으로 바뀔 때까지 대기...';
            desc = '지금 누르면 부정출발 처리됩니다!';
        } else if (this.state === 'click') {
            bgClass = 'bg-click';
            icon = '🎯';
            title = '지금 클릭하세요!';
            desc = '클릭!! CLICK!!';
        } else if (this.state === 'early') {
            bgClass = 'bg-early';
            icon = '⚠️';
            title = '너무 빨랐습니다!';
            desc = '초록색으로 바뀌기 전에 눌렀습니다. 화면을 클릭해 다시 시도하세요.';
        } else if (this.state === 'result') {
            bgClass = 'bg-result';
            icon = '⚡';
            title = `${lastScore} ms`;
            desc = `라운드 ${this.currentRound}/${this.maxRounds} 완료! 화면을 클릭해 다음 라운드로 진행하세요.`;
        } else if (this.state === 'finished') {
            const avg = Math.round(this.scores.reduce((a, b) => a + b, 0) / this.scores.length);
            const min = Math.min(...this.scores);
            bgClass = 'bg-finished';
            icon = '🏆';
            title = `평균 반응속도: ${avg} ms`;

            let tier = '게이머';
            if (avg < 180) tier = '신인류 / 초인 (Top 0.1%)';
            else if (avg < 220) tier = '프로게이머 수준 (Top 1%)';
            else if (avg < 260) tier = '우수한 반응속도 (상위 15%)';
            else if (avg < 320) tier = '일반인 평균 수준';
            else tier = '약간 졸린 상태 😴';

            desc = `최고 기록: ${min}ms | 판정: ${tier}<br>화면을 클릭하면 다시 도전합니다.`;
        }

        this.container.className = `reflex-screen ${bgClass}`;
        this.container.innerHTML = `
            <div class="reflex-content">
                <div class="reflex-icon">${icon}</div>
                <h2 class="reflex-title">${title}</h2>
                <p class="reflex-desc">${desc}</p>
                <div class="reflex-rounds">
                    ${Array.from({ length: this.maxRounds }).map((_, i) => `
                        <span class="round-dot ${i < this.scores.length ? 'filled' : ''}">${this.scores[i] ? this.scores[i] + 'ms' : (i + 1)}</span>
                    `).join('')}
                </div>
            </div>
        `;
    }
}

window.reflexGame = new ReflexTestGame();
