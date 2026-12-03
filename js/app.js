// 전체 사이트 내비게이션 및 컨트롤러
document.addEventListener('DOMContentLoaded', () => {
    function track(eventName, params = {}) {
        if (typeof window.trackEvent === 'function') {
            window.trackEvent(eventName, params);
        }
    }

    // 1. 사운드 시스템 초기화 및 토글
    const soundToggleBtn = document.getElementById('btn-sound-toggle');
    if (soundToggleBtn) {
        soundToggleBtn.addEventListener('click', () => {
            const isEnabled = window.soundFX.toggleSound();
            soundToggleBtn.innerHTML = isEnabled ? '🔊 사운드 ON' : '🔇 사운드 OFF';
            soundToggleBtn.classList.toggle('muted', !isEnabled);
        });
    }

    // 2. 탭 전환 처리
    const tabBtns = document.querySelectorAll('.nav-tab-btn');
    const gameSections = document.querySelectorAll('.game-section');

    function switchTab(targetId) {
        tabBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === targetId);
        });

        gameSections.forEach(sec => {
            const isActive = sec.id === `section-${targetId}`;
            sec.classList.toggle('active', isActive);
            if (isActive) {
                // 탭 진입 시 해당 게임 리사이즈 또는 초기화
                if (targetId === 'qwer-aim') {
                    window.qwerAimGame.resize();
                    window.qwerAimGame.render();
                } else if (targetId === 'ladder') {
                    window.ladderGame.resize();
                    window.ladderGame.render();
                } else if (targetId === 'roulette') {
                    window.rouletteGame.resize();
                    window.rouletteGame.render();
                }
            }
        });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
            track('select_game', { game_name: btn.dataset.tab });
            if (window.soundFX) window.soundFX.playStep();
        });
    });

    // -------------------------------------------------------------
    // 3. QWER 피지컬 에임 게임 컨트롤
    // -------------------------------------------------------------
    const qwerCanvas = document.getElementById('qwer-canvas');
    if (qwerCanvas) {
        window.qwerAimGame.init(qwerCanvas);
    }

    const btnQwerStart = document.getElementById('btn-qwer-start');
    const selectQwerMode = document.getElementById('select-qwer-mode');
    const selectQwerDiff = document.getElementById('select-qwer-diff');
    const modalQwerResult = document.getElementById('qwer-result-modal');
    const btnQwerRestart = document.getElementById('btn-qwer-restart');
    const btnQwerCloseModal = document.getElementById('btn-qwer-close-modal');

    if (btnQwerStart) {
        btnQwerStart.addEventListener('click', () => {
            const mode = selectQwerMode ? selectQwerMode.value : 'time30';
            const diff = selectQwerDiff ? selectQwerDiff.value : 'normal';
            track('game_start', { game_name: 'qwer-aim', mode, difficulty: diff });
            window.qwerAimGame.start(mode, diff);
        });
    }

    if (btnQwerRestart) {
        btnQwerRestart.addEventListener('click', () => {
            modalQwerResult.classList.remove('active');
            const mode = selectQwerMode ? selectQwerMode.value : 'time30';
            const diff = selectQwerDiff ? selectQwerDiff.value : 'normal';
            track('game_start', { game_name: 'qwer-aim', mode, difficulty: diff, restart: true });
            window.qwerAimGame.start(mode, diff);
        });
    }

    if (btnQwerCloseModal) {
        btnQwerCloseModal.addEventListener('click', () => {
            modalQwerResult.classList.remove('active');
        });
    }

    // -------------------------------------------------------------
    // 4. 사다리 타기 컨트롤
    // -------------------------------------------------------------
    const ladderCanvas = document.getElementById('ladder-canvas');
    const ladderTopInputs = document.getElementById('ladder-top-inputs');
    const ladderBottomInputs = document.getElementById('ladder-bottom-inputs');
    const ladderCountSelect = document.getElementById('ladder-player-count');
    const btnLadderShuffle = document.getElementById('btn-ladder-shuffle');
    const btnLadderStartAll = document.getElementById('btn-ladder-start-all');

    if (ladderCanvas) {
        window.ladderGame.init(ladderCanvas);
        renderLadderInputs();
    }

    function renderLadderInputs() {
        if (!ladderTopInputs || !ladderBottomInputs) return;

        ladderTopInputs.innerHTML = '';
        ladderBottomInputs.innerHTML = '';

        const count = window.ladderGame.playerCount;

        for (let i = 0; i < count; i++) {
            // 상단 플레이어 슬롯
            const topSlot = document.createElement('div');
            topSlot.className = 'ladder-slot top-slot';
            topSlot.innerHTML = `
                <button class="btn-player-start" title="클릭해서 이 참가자 타기" style="border-color:${window.ladderGame.colors[i % window.ladderGame.colors.length]}">
                    <span class="player-dot" style="background:${window.ladderGame.colors[i % window.ladderGame.colors.length]}"></span>
                    <input type="text" value="${window.ladderGame.players[i]}" class="input-ladder-player" data-idx="${i}" />
                    <span class="start-hint">▶</span>
                </button>
            `;

            // 플레이어 이름 변경 이벤트
            const pInput = topSlot.querySelector('input');
            pInput.addEventListener('change', (e) => {
                window.ladderGame.players[i] = e.target.value.trim() || `참가자 ${i + 1}`;
            });

            // 개별 플레이어 타기 클릭
            topSlot.querySelector('.btn-player-start').addEventListener('click', (e) => {
                if (e.target.tagName.toLowerCase() === 'input') return;
                window.ladderGame.startPlayer(i);
            });

            ladderTopInputs.appendChild(topSlot);

            // 하단 결과 슬롯
            const botSlot = document.createElement('div');
            botSlot.className = 'ladder-slot bottom-slot';
            botSlot.id = `ladder-res-slot-${i}`;
            botSlot.innerHTML = `
                <input type="text" value="${window.ladderGame.results[i]}" class="input-ladder-result" data-idx="${i}" />
            `;

            const rInput = botSlot.querySelector('input');
            rInput.addEventListener('change', (e) => {
                window.ladderGame.results[i] = e.target.value.trim() || `결과 ${i + 1}`;
            });

            ladderBottomInputs.appendChild(botSlot);
        }
    }

    if (ladderCountSelect) {
        ladderCountSelect.addEventListener('change', (e) => {
            const count = parseInt(e.target.value, 10);
            window.ladderGame.setPlayerCount(count);
            renderLadderInputs();
        });
    }

    if (btnLadderShuffle) {
        btnLadderShuffle.addEventListener('click', () => {
            // 하이라이트 클래스 제거
            document.querySelectorAll('.ladder-winner-highlight').forEach(el => el.classList.remove('ladder-winner-highlight'));
            window.ladderGame.generateLadder();
            window.ladderGame.render();
            if (window.soundFX) window.soundFX.playStep();
        });
    }

    if (btnLadderStartAll) {
        btnLadderStartAll.addEventListener('click', () => {
            document.querySelectorAll('.ladder-winner-highlight').forEach(el => el.classList.remove('ladder-winner-highlight'));
            track('game_start', { game_name: 'ladder', player_count: window.ladderGame.playerCount });
            window.ladderGame.startAll();
        });
    }

    // -------------------------------------------------------------
    // 5. 돌림판(룰렛) 컨트롤
    // -------------------------------------------------------------
    const rouletteCanvas = document.getElementById('roulette-canvas');
    const btnRouletteSpin = document.getElementById('btn-roulette-spin');
    const rouletteInputList = document.getElementById('roulette-input-list');
    const btnAddRouletteItem = document.getElementById('btn-add-roulette-item');
    const roulettePresetSelect = document.getElementById('select-roulette-preset');
    const rouletteWinnerModal = document.getElementById('roulette-winner-modal');
    const btnCloseRouletteModal = document.getElementById('btn-close-roulette-modal');

    if (rouletteCanvas) {
        window.rouletteGame.init(rouletteCanvas);
        renderRouletteList();
    }

    function renderRouletteList() {
        if (!rouletteInputList) return;
        rouletteInputList.innerHTML = '';

        window.rouletteGame.items.forEach((item, idx) => {
            const div = document.createElement('div');
            div.className = 'roulette-item-row';
            div.innerHTML = `
                <span class="color-dot" style="background:${window.rouletteGame.colors[idx % window.rouletteGame.colors.length]}"></span>
                <input type="text" class="input-roulette-item" value="${item}" data-idx="${idx}" />
                <button class="btn-del-item" data-idx="${idx}" title="삭제">×</button>
            `;

            // 수정 이벤트
            div.querySelector('input').addEventListener('input', (e) => {
                window.rouletteGame.items[idx] = e.target.value.trim() || `항목 ${idx + 1}`;
                window.rouletteGame.render();
            });

            // 삭제 이벤트
            div.querySelector('.btn-del-item').addEventListener('click', () => {
                if (window.rouletteGame.items.length <= 2) {
                    alert('최소 2개 이상의 항목이 필요합니다.');
                    return;
                }
                window.rouletteGame.items.splice(idx, 1);
                renderRouletteList();
                window.rouletteGame.render();
            });

            rouletteInputList.appendChild(div);
        });
    }

    if (btnAddRouletteItem) {
        btnAddRouletteItem.addEventListener('click', () => {
            if (window.rouletteGame.items.length >= 12) {
                alert('최대 12개까지 추가할 수 있습니다.');
                return;
            }
            window.rouletteGame.items.push(`새 항목 ${window.rouletteGame.items.length + 1}`);
            renderRouletteList();
            window.rouletteGame.render();
        });
    }

    if (roulettePresetSelect) {
        const presets = {
            lunch: ['치킨 🍗', '피자 🍕', '삼겹살 🥩', '햄버거 🍔', '국밥 🍲', '샐러드 🥗'],
            penalty: ['노래 한곡 🎤', '엉덩이 이름쓰기 💃', '물 한컵 원샷 💧', '딱밤 맞기 💥', '애교 부리기 💖', '봐주기 😇'],
            coffee: ['내가 쏜다 ☕', '너가 쏜다 💸', '사다리 재경기 🪜', '더치페이 🤝'],
            lol: ['탑 (TOP) 🛡️', '정글 (JUG) 🌲', '미드 (MID) ⚡', '원딜 (ADC) 🏹', '서폿 (SUP) 💖']
        };

        roulettePresetSelect.addEventListener('change', (e) => {
            const key = e.target.value;
            if (presets[key]) {
                window.rouletteGame.setItems([...presets[key]]);
                renderRouletteList();
            }
        });
    }

    if (btnRouletteSpin) {
        btnRouletteSpin.addEventListener('click', () => {
            track('game_start', { game_name: 'roulette', item_count: window.rouletteGame.items.length });
            window.rouletteGame.spin();
        });
    }

    if (btnCloseRouletteModal) {
        btnCloseRouletteModal.addEventListener('click', () => {
            rouletteWinnerModal.classList.remove('active');
        });
    }

    // -------------------------------------------------------------
    // 6. 제비뽑기 컨트롤
    // -------------------------------------------------------------
    const drawLotsContainer = document.getElementById('draw-lots-container');
    const drawTotalSelect = document.getElementById('select-draw-total');
    const drawWinSelect = document.getElementById('select-draw-win');
    const btnDrawReset = document.getElementById('btn-draw-reset');
    const btnDrawRevealAll = document.getElementById('btn-draw-reveal-all');

    if (drawLotsContainer) {
        window.drawLotsGame.init(drawLotsContainer);
    }

    function updateDrawConfig() {
        const total = parseInt(drawTotalSelect.value, 10);
        const win = parseInt(drawWinSelect.value, 10);
        window.drawLotsGame.setPreset(total, win);
    }

    if (drawTotalSelect && drawWinSelect) {
        drawTotalSelect.addEventListener('change', () => {
            // winSelect 옵션 갱신 (당첨 수는 전체 수 미만이어야 함)
            const total = parseInt(drawTotalSelect.value, 10);
            drawWinSelect.innerHTML = '';
            for (let i = 1; i < total; i++) {
                const opt = document.createElement('option');
                opt.value = i;
                opt.textContent = `${i}명 당첨`;
                drawWinSelect.appendChild(opt);
            }
            updateDrawConfig();
        });

        drawWinSelect.addEventListener('change', updateDrawConfig);
    }

    if (btnDrawReset) {
        btnDrawReset.addEventListener('click', () => {
            updateDrawConfig();
            if (window.soundFX) window.soundFX.playStep();
        });
    }

    if (btnDrawRevealAll) {
        btnDrawRevealAll.addEventListener('click', () => {
            window.drawLotsGame.revealAll();
        });
    }

    // -------------------------------------------------------------
    // 7. 신호 반응속도 테스트 컨트롤
    // -------------------------------------------------------------
    const reflexContainer = document.getElementById('reflex-container');
    if (reflexContainer) {
        window.reflexGame.init(reflexContainer);
    }

    const btnReflexRestart = document.getElementById('btn-reflex-restart');
    if (btnReflexRestart) {
        btnReflexRestart.addEventListener('click', () => {
            window.reflexGame.reset();
            window.reflexGame.startRound();
        });
    }
});
