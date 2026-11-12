// 제비뽑기 (Fortune Draw) 모듈
class DrawLotsGame {
    constructor() {
        this.container = null;
        this.totalCards = 6;
        this.winCount = 1;
        this.winText = '당첨 🎉';
        this.loseText = '꽝 💨';
        this.cards = [];
        this.customItems = []; // 커스텀 모드일 때
    }

    init(containerEl) {
        this.container = containerEl;
        this.generateCards();
    }

    setPreset(total, win, winText = '당첨 🎉', loseText = '꽝 💨') {
        this.totalCards = Math.max(2, Math.min(20, total));
        this.winCount = Math.max(1, Math.min(this.totalCards - 1, win));
        this.winText = winText;
        this.loseText = loseText;
        this.customItems = [];
        this.generateCards();
    }

    setCustomList(itemList) {
        this.customItems = itemList;
        this.totalCards = itemList.length;
        this.generateCards();
    }

    generateCards() {
        if (!this.container) return;

        // 아이템 풀 만들기
        let items = [];
        if (this.customItems && this.customItems.length > 0) {
            items = [...this.customItems];
        } else {
            for (let i = 0; i < this.winCount; i++) items.push(this.winText);
            while (items.length < this.totalCards) items.push(this.loseText);
        }

        // 피셔-예이츠 셔플
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }

        this.cards = items.map((content, idx) => ({
            id: idx,
            content,
            isRevealed: false,
            isWin: content.includes('당첨') || content.includes('🎉') || content.includes('🎁') || content.includes('1등')
        }));

        this.render();
    }

    flipCard(index) {
        const card = this.cards[index];
        if (!card || card.isRevealed) return;

        card.isRevealed = true;
        if (window.soundFX) {
            window.soundFX.playFlip();
            if (card.isWin) {
                setTimeout(() => window.soundFX.playHit('R', 3), 150);
            }
        }

        const cardEl = this.container.querySelector(`[data-card-id="${index}"]`);
        if (cardEl) {
            cardEl.classList.add('flipped');
        }

        // 모든 카드 오픈 여부 체크
        const allRevealed = this.cards.every(c => c.isRevealed);
        if (allRevealed && window.soundFX) {
            setTimeout(() => window.soundFX.playFanfare(), 300);
        }
    }

    revealAll() {
        this.cards.forEach((card, idx) => {
            if (!card.isRevealed) {
                card.isRevealed = true;
                const cardEl = this.container.querySelector(`[data-card-id="${idx}"]`);
                if (cardEl) cardEl.classList.add('flipped');
            }
        });
        if (window.soundFX) window.soundFX.playFanfare();
    }

    render() {
        this.container.innerHTML = '';
        const grid = document.createElement('div');
        grid.className = 'draw-lots-grid';

        this.cards.forEach((card, idx) => {
            const cardEl = document.createElement('div');
            cardEl.className = `draw-card ${card.isRevealed ? 'flipped' : ''}`;
            cardEl.setAttribute('data-card-id', idx);

            cardEl.innerHTML = `
                <div class="card-inner">
                    <div class="card-front">
                        <div class="card-pattern"></div>
                        <span class="card-num">#${idx + 1}</span>
                        <div class="card-icon">❓</div>
                        <span class="card-tap-hint">터치하여 뽑기</span>
                    </div>
                    <div class="card-back ${card.isWin ? 'win' : 'lose'}">
                        <div class="result-badge">${card.isWin ? 'WIN' : 'RESULT'}</div>
                        <div class="result-text">${card.content}</div>
                    </div>
                </div>
            `;

            cardEl.addEventListener('click', () => this.flipCard(idx));
            grid.appendChild(cardEl);
        });

        this.container.appendChild(grid);
    }
}

window.drawLotsGame = new DrawLotsGame();
