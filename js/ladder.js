// 인터랙티브 사다리 타기 게임 모듈
class LadderGame {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.playerCount = 4;
        this.players = ['참가자 1', '참가자 2', '참가자 3', '참가자 4'];
        this.results = ['당첨 🎁', '벌칙 💣', '커피 ☕', '꽝 💨'];

        this.ladderLines = []; // 가로선 정보 [{ fromCol, toCol, yRate, id }]
        this.verticalCount = 4;
        this.rows = 12; // 가로 발판 구간 수

        this.animatingPaths = []; // 진행 중인 애니메이션
        this.isAnimating = false;
        this.completedPlayers = new Set();
        this.colors = ['#00f0ff', '#ff2a5f', '#00ff88', '#ffd700', '#a855f7', '#ff8400', '#3b82f6', '#ec4899'];
    }

    init(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        this.generateLadder();
        this.render();

        window.addEventListener('resize', () => {
            this.resize();
            this.render();
        });
    }

    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = 420;
    }

    setPlayerCount(count) {
        count = Math.max(2, Math.min(8, count));
        this.playerCount = count;
        this.verticalCount = count;

        // 플레이어 및 결과 배열 크기 동기화
        while (this.players.length < count) {
            this.players.push(`참가자 ${this.players.length + 1}`);
            this.results.push(this.players.length % 2 === 0 ? '벌칙 💀' : '통과 🍀');
        }
        while (this.players.length > count) {
            this.players.pop();
            this.results.pop();
        }

        this.generateLadder();
        this.render();
    }

    generateLadder() {
        this.ladderLines = [];
        this.completedPlayers.clear();
        this.animatingPaths = [];

        const numCols = this.verticalCount;
        const rows = 10;

        // 인접한 가로선이 겹치지 않도록 랜덤 배치
        for (let r = 1; r < rows; r++) {
            const yRate = r / rows;
            for (let c = 0; c < numCols - 1; c++) {
                // 45% 확률로 가로선 연결, 단 바로 왼쪽 열에 같은 y가 없어야 함
                const hasLeft = this.ladderLines.some(l => l.yRate === yRate && l.fromCol === c - 1);
                if (!hasLeft && Math.random() < 0.48) {
                    this.ladderLines.push({
                        fromCol: c,
                        toCol: c + 1,
                        yRate: yRate
                    });
                }
            }
        }

        // 고립된 세로줄이 없도록 최소한의 연결 보장
        for (let c = 0; c < numCols - 1; c++) {
            const hasConnection = this.ladderLines.some(l => l.fromCol === c || l.toCol === c);
            if (!hasConnection) {
                const yRate = (Math.floor(Math.random() * (rows - 2)) + 1) / rows;
                this.ladderLines.push({ fromCol: c, toCol: c + 1, yRate });
            }
        }

        // yRate 기준 정렬
        this.ladderLines.sort((a, b) => a.yRate - b.yRate);
    }

    getColX(colIndex) {
        const padding = 50;
        const usableWidth = this.canvas.width - padding * 2;
        const spacing = usableWidth / (this.verticalCount - 1);
        return padding + colIndex * spacing;
    }

    getY(yRate) {
        const topPadding = 25;
        const bottomPadding = 25;
        const usableHeight = this.canvas.height - topPadding - bottomPadding;
        return topPadding + yRate * usableHeight;
    }

    // 특정 참가자의 사다리 경로 좌표 배열 계산
    computePath(playerIndex) {
        const waypoints = [];
        let currentCol = playerIndex;
        let currentYRate = 0;

        waypoints.push({ x: this.getColX(currentCol), y: this.getY(0) });

        // 사다리를 위에서 아래로 스캔
        const sortedLines = [...this.ladderLines].sort((a, b) => a.yRate - b.yRate);

        for (const line of sortedLines) {
            if (line.yRate > currentYRate) {
                if (line.fromCol === currentCol) {
                    // 오른쪽으로 이동하는 다리 만남
                    waypoints.push({ x: this.getColX(currentCol), y: this.getY(line.yRate) });
                    currentCol = line.toCol;
                    waypoints.push({ x: this.getColX(currentCol), y: this.getY(line.yRate) });
                    currentYRate = line.yRate;
                } else if (line.toCol === currentCol) {
                    // 왼쪽으로 이동하는 다리 만남
                    waypoints.push({ x: this.getColX(currentCol), y: this.getY(line.yRate) });
                    currentCol = line.fromCol;
                    waypoints.push({ x: this.getColX(currentCol), y: this.getY(line.yRate) });
                    currentYRate = line.yRate;
                }
            }
        }

        // 마지막 바닥까지 도착
        waypoints.push({ x: this.getColX(currentCol), y: this.getY(1.0) });

        return {
            playerIndex,
            destinationCol: currentCol,
            waypoints,
            color: this.colors[playerIndex % this.colors.length]
        };
    }

    // 단일 플레이어 타기 시작
    startPlayer(playerIndex) {
        if (this.isAnimating) return;

        const pathData = this.computePath(playerIndex);
        this.animatingPaths = [{
            ...pathData,
            segmentIndex: 0,
            segmentProgress: 0,
            visitedPoints: [pathData.waypoints[0]]
        }];

        this.isAnimating = true;
        this.animateStep();
    }

    // 모든 플레이어 동시 타기
    startAll() {
        if (this.isAnimating) return;

        this.animatingPaths = [];
        for (let i = 0; i < this.verticalCount; i++) {
            const pathData = this.computePath(i);
            this.animatingPaths.push({
                ...pathData,
                segmentIndex: 0,
                segmentProgress: 0,
                visitedPoints: [pathData.waypoints[0]]
            });
        }

        this.isAnimating = true;
        this.animateStep();
    }

    animateStep() {
        if (!this.isAnimating) return;

        let anyActive = false;
        const speed = 0.055; // 진행 속도

        for (const item of this.animatingPaths) {
            if (item.segmentIndex < item.waypoints.length - 1) {
                anyActive = true;
                item.segmentProgress += speed;

                const p1 = item.waypoints[item.segmentIndex];
                const p2 = item.waypoints[item.segmentIndex + 1];

                const currentX = p1.x + (p2.x - p1.x) * Math.min(1, item.segmentProgress);
                const currentY = p1.y + (p2.y - p1.y) * Math.min(1, item.segmentProgress);
                item.currentPos = { x: currentX, y: currentY };

                if (item.segmentProgress >= 1.0) {
                    item.segmentIndex++;
                    item.segmentProgress = 0;
                    item.visitedPoints.push(p2);
                    if (window.soundFX) window.soundFX.playStep();
                }
            } else {
                // 도착 완료
                if (!this.completedPlayers.has(item.playerIndex)) {
                    this.completedPlayers.add(item.playerIndex);
                    if (window.soundFX) window.soundFX.playHit('W', 2);
                    this.triggerPlayerResult(item.playerIndex, item.destinationCol);
                }
            }
        }

        this.render();

        if (anyActive) {
            requestAnimationFrame(() => this.animateStep());
        } else {
            this.isAnimating = false;
            if (window.soundFX) window.soundFX.playFanfare();
        }
    }

    triggerPlayerResult(playerIndex, destIndex) {
        const playerName = this.players[playerIndex];
        const resultName = this.results[destIndex];
        console.log(`[사다리 완료] ${playerName} -> ${resultName}`);

        // 결과 카드 하이라이트
        const resCard = document.getElementById(`ladder-res-slot-${destIndex}`);
        if (resCard) {
            resCard.classList.add('ladder-winner-highlight');
        }
    }

    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);

        // 배경 그리드
        ctx.fillStyle = '#0d111b';
        ctx.fillRect(0, 0, w, h);

        // 1. 기본 세로선 렌더링
        ctx.strokeStyle = '#273147';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        for (let c = 0; c < this.verticalCount; c++) {
            const x = this.getColX(c);
            ctx.beginPath();
            ctx.moveTo(x, this.getY(0));
            ctx.lineTo(x, this.getY(1.0));
            ctx.stroke();
        }

        // 2. 가로선 렌더링
        ctx.strokeStyle = '#394663';
        ctx.lineWidth = 3;
        for (const line of this.ladderLines) {
            const x1 = this.getColX(line.fromCol);
            const x2 = this.getColX(line.toCol);
            const y = this.getY(line.yRate);
            ctx.beginPath();
            ctx.moveTo(x1, y);
            ctx.lineTo(x2, y);
            ctx.stroke();
        }

        // 3. 이동 중인 경로 선 그리기
        for (const item of this.animatingPaths) {
            ctx.save();
            ctx.strokeStyle = item.color;
            ctx.lineWidth = 5;
            ctx.shadowColor = item.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();

            // 방문한 포인트들
            if (item.visitedPoints.length > 0) {
                ctx.moveTo(item.visitedPoints[0].x, item.visitedPoints[0].y);
                for (let i = 1; i < item.visitedPoints.length; i++) {
                    ctx.lineTo(item.visitedPoints[i].x, item.visitedPoints[i].y);
                }
            }

            // 현재 진행 중인 위치까지 선 잇기
            if (item.currentPos) {
                ctx.lineTo(item.currentPos.x, item.currentPos.y);
            }
            ctx.stroke();

            // 이동 중인 말(헤드)
            if (item.currentPos) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(item.currentPos.x, item.currentPos.y, 7, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}

window.ladderGame = new LadderGame();
