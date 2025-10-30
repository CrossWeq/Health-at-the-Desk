class HealthTimer {
    constructor() {
        this.isRunning = false;
        this.isSitting = true;
        this.sittingTime = 20; // dakika
        this.standingTime = 10; // dakika
        this.currentTime = 0; // saniye
        this.totalTime = 0; // saniye
        this.soundEnabled = true;
        this.reminderCount = 0;
        this.maxReminders = 10;
        this.reminderInterval = null;
        this.timerInterval = null;
        this.clockInterval = null;
        this.isClockFullscreen = false;
        this.isTimerFullscreen = false;
        this.isAlertActive = false;
        this.endTimestampMs = null;
        this.lang = 'en'; // default language
        
        this.initializeElements();
        this.initializeEventListeners();
        this.startClock();
        this.loadSettings();
        this.loadProjectTones();
        document.addEventListener('visibilitychange', () => this.onVisibilityChange());
    }

    initializeElements() {
        // DOM elementleri
        this.themeToggle = document.getElementById('themeToggle');
        this.helpBtn = document.getElementById('helpBtn');
        this.helpModal = document.getElementById('helpModal');
        this.helpClose = document.getElementById('helpClose');
        this.helpBackdrop = document.getElementById('helpBackdrop');
        this.langSwitch = document.getElementById('langSwitch');
        this.langDock = document.getElementById('langDock');
        this.langTrigger = document.getElementById('langTrigger');
        this.langToggleBtn = document.getElementById('langToggleBtn');
        this.langPanel = document.getElementById('langPanel');
        this.clock = document.getElementById('clock');
        this.time = document.getElementById('time');
        this.seconds = document.getElementById('seconds');
        
        this.settingsPanel = document.getElementById('settingsPanel');
        this.sittingTimeInput = document.getElementById('sittingTime');
        this.standingTimeInput = document.getElementById('standingTime');
        this.startBtn = document.getElementById('startBtn');
        this.alarmToneSelect = document.getElementById('alarmTone');
        
        this.timerDisplay = document.getElementById('timerDisplay');
        this.currentStatus = document.getElementById('currentStatus');
        this.timerProgress = document.getElementById('timerProgress');
        this.timerText = document.getElementById('timerText');
        
        this.actionButtons = document.getElementById('actionButtons');
        this.standUpBtn = document.getElementById('standUpBtn');
        this.sitDownBtn = document.getElementById('sitDownBtn');
        
        this.soundToggle = document.getElementById('soundToggle');
        this.soundIcon = this.soundToggle.querySelector('.sound-icon');
        this.soundText = this.soundToggle.querySelector('.sound-text');
        
        this.restartBtn = document.getElementById('restartBtn');
        this.statusValue = document.getElementById('statusValue');
        this.soundStatus = document.getElementById('soundStatus');
        this.pickSoundsDirBtn = document.getElementById('pickSoundsDirBtn');
    }

    initializeEventListeners() {
        // Tema değiştirme
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // Başlat butonu
        this.startBtn.addEventListener('click', () => this.startTimer());
        
        // Aksiyon butonları
        this.standUpBtn.addEventListener('click', () => this.standUp());
        this.sitDownBtn.addEventListener('click', () => this.sitDown());
        
        // Kontrol butonları
        this.soundToggle.addEventListener('click', () => this.toggleSound());
        this.restartBtn.addEventListener('click', () => this.restart());
        // Saat tıklaması ile tam ekran
        this.clock.addEventListener('click', () => this.toggleClockFullscreen());
        // Geri sayım tıklaması ile tam ekran
        this.timerDisplay.addEventListener('click', () => this.toggleTimerFullscreen());
        // Sounds klasörü seçimi
        if (this.pickSoundsDirBtn && window.showDirectoryPicker) {
            this.pickSoundsDirBtn.addEventListener('click', () => this.pickSoundsFolder());
        }
        
        // Input değişiklikleri
        this.sittingTimeInput.addEventListener('change', () => this.updateSettings());
        this.standingTimeInput.addEventListener('change', () => this.updateSettings());
        if (this.alarmToneSelect) {
            this.alarmToneSelect.addEventListener('change', () => this.previewAndSaveTone());
        }
        // Dosya yükleme kaldırıldı

        // Help modal
        if (this.helpBtn && this.helpModal) {
            this.helpBtn.addEventListener('click', () => this.openHelp());
        }
        if (this.helpClose) this.helpClose.addEventListener('click', () => this.closeHelp());
        if (this.helpBackdrop) this.helpBackdrop.addEventListener('click', () => this.closeHelp());

        // Language switching
        const onLangClick = (container) => {
            container.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-lang]');
                if (!btn) return;
                const lang = btn.getAttribute('data-lang');
                this.setLanguage(lang);
            });
        };
        if (this.langSwitch) onLangClick(this.langSwitch);
        if (this.langDock) onLangClick(this.langDock);
        if (this.langPanel) onLangClick(this.langPanel);

        // Toggle panel from trigger image
        if (this.langTrigger && this.langPanel) {
            this.langTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const willOpen = !this.langPanel.classList.contains('open');
                this.setLangPanelOpen(willOpen);
            });
            // close when clicking outside
            document.addEventListener('click', (e) => {
                if (!this.langPanel.classList.contains('open')) return;
                if (this.langPanel.contains(e.target) || this.langTrigger.contains(e.target)) return;
                this.setLangPanelOpen(false);
            });
            window.addEventListener('resize', () => {
                if (this.langPanel.classList.contains('open')) this.setLangPanelOpen(true);
            });
        }
    }

    toggleClockFullscreen() {
        this.isClockFullscreen = !this.isClockFullscreen;
        document.body.classList.toggle('clock-fullscreen', this.isClockFullscreen);
    }

    toggleTimerFullscreen() {
        const displayEl = this.timerDisplay;
        const circleEl = this.timerDisplay.querySelector('.timer-circle') || displayEl;
        const circleRect = circleEl.getBoundingClientRect();
        const cx = circleRect.left + circleRect.width / 2;
        const cy = circleRect.top + circleRect.height / 2;
        const rStart = Math.min(circleRect.width, circleRect.height) / 2;

        // CSS değişkenlerini ayarla (px cinsinden)
        document.body.style.setProperty('--cx', cx + 'px');
        document.body.style.setProperty('--cy', cy + 'px');
        document.body.style.setProperty('--rStart', rStart + 'px');

        if (!this.isTimerFullscreen) {
            // Enter: önce revealing state, sonra fullscreen + active
            document.body.classList.add('timer-revealing');
            // Reflow
            void displayEl.offsetWidth;
            document.body.classList.add('timer-fullscreen');
            document.body.classList.add('timer-revealing-active');

            const onEnd = (e) => {
                if (e.propertyName !== 'clip-path') return;
                displayEl.removeEventListener('transitionend', onEnd);
                document.body.classList.remove('timer-revealing');
                document.body.classList.remove('timer-revealing-active');
                this.isTimerFullscreen = true;
            };
            displayEl.addEventListener('transitionend', onEnd);
        } else {
            // Exit: fullscreen açıkken, hiding state ile küçült, bitince fullscreen'i kaldır
            document.body.classList.add('timer-hiding');
            // Reflow
            void displayEl.offsetWidth;
            document.body.classList.add('timer-hiding-active');

            const onEnd = (e) => {
                if (e.propertyName !== 'clip-path') return;
                displayEl.removeEventListener('transitionend', onEnd);
                document.body.classList.remove('timer-hiding');
                document.body.classList.remove('timer-hiding-active');
                document.body.classList.remove('timer-fullscreen');
                this.isTimerFullscreen = false;
            };
            displayEl.addEventListener('transitionend', onEnd);
        }
    }

    startClock() {
        this.clockInterval = setInterval(() => {
            const now = new Date();
            const hours = now.getHours().toString().padStart(2, '0');
            const minutes = now.getMinutes().toString().padStart(2, '0');
            const secs = now.getSeconds().toString().padStart(2, '0');
            
            this.time.textContent = `${hours}:${minutes}`;
            this.seconds.textContent = secs;
        }, 1000);
    }

    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        this.themeToggle.querySelector('.theme-icon').textContent = isDark ? '☀️' : '🌙';
        this.saveSettings();
    }

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        this.soundIcon.textContent = this.soundEnabled ? '🔊' : '🔇';
        this.soundText.textContent = this.soundEnabled ? 'Ses Açık' : 'Ses Kapalı';
        this.soundStatus.textContent = this.soundEnabled ? 'Açık' : 'Kapalı';
        
        // Ses durumuna bakmaksızın ses efekti çal
        if (this.soundEnabled) {
            this.playSound('mode-on');
        } else {
            this.playSound('mode-off');
        }
        
        this.saveSettings();
    }

    updateSettings() {
        this.sittingTime = parseInt(this.sittingTimeInput.value);
        this.standingTime = parseInt(this.standingTimeInput.value);
        this.saveSettings();
    }

    previewAndSaveTone() {
        const selected = this.getSelectedTone();
        if (selected.startsWith('url:')) {
            this.playAudioUrl(selected.slice(4), 0.8);
        } else {
            this.playMelody(selected, 0.25);
        }
        this.saveSettings();
    }

    getSelectedTone() {
        return this.alarmToneSelect ? this.alarmToneSelect.value : 'melody1';
    }

    playSelectedTone() {
        const tone = this.getSelectedTone();
        if (tone.startsWith('url:')) {
            this.playAudioUrl(tone.slice(4), 1.0);
        } else {
            this.playMelody(tone, 0.4);
        }
    }

    async loadProjectTones() {
        // Önce window.SOUNDS_MANIFEST varsa onu kullan (file:// için güvenli)
        const manifestArray = Array.isArray(window.SOUNDS_MANIFEST) ? window.SOUNDS_MANIFEST : null;
        if (manifestArray && this.alarmToneSelect) {
            this.alarmToneSelect.innerHTML = '';
            manifestArray.forEach(name => {
                const url = `sounds/${name}`;
                const opt = document.createElement('option');
                opt.value = `url:${url}`;
                const label = name.replace(/\.[^/.]+$/, '');
                opt.textContent = label;
                this.alarmToneSelect.appendChild(opt);
            });
            const saved = JSON.parse(localStorage.getItem('healthTimerSettings') || '{}');
            if (saved.alarmTone) {
                const match = Array.from(this.alarmToneSelect.options).find(o => o.value === saved.alarmTone);
                if (match) this.alarmToneSelect.value = saved.alarmTone;
            }
            return;
        }

        // Değilse HTTP/HTTPS ortamında JSON'dan yüklemeyi dene
        try {
            const res = await fetch('sounds/manifest.json', { cache: 'no-store' });
            if (res.ok) {
                const files = await res.json();
                if (Array.isArray(files) && this.alarmToneSelect) {
                    this.alarmToneSelect.innerHTML = '';
                    files.forEach(name => {
                        const url = `sounds/${name}`;
                        const opt = document.createElement('option');
                        opt.value = `url:${url}`;
                        const label = name.replace(/\.[^/.]+$/, '');
                        opt.textContent = label;
                        this.alarmToneSelect.appendChild(opt);
                    });
                    const saved = JSON.parse(localStorage.getItem('healthTimerSettings') || '{}');
                    if (saved.alarmTone) {
                        const match = Array.from(this.alarmToneSelect.options).find(o => o.value === saved.alarmTone);
                        if (match) this.alarmToneSelect.value = saved.alarmTone;
                    }
                    return;
                }
            }
        } catch (e) {}
        this.showNoSoundsOption('manifest yok; Klasör Seç ile içeri alabilirsin');
    }

    showNoSoundsOption(reason) {
        if (!this.alarmToneSelect) return;
        this.alarmToneSelect.innerHTML = '';
        const opt = document.createElement('option');
        opt.value = '';
        opt.disabled = true;
        opt.selected = true;
        opt.textContent = 'Ses bulunamadı - sounds/manifest.json ekleyin';
        this.alarmToneSelect.appendChild(opt);
        console.warn('[Ses Yükleme]', reason);
    }

    async pickSoundsFolder() {
        try {
            const dirHandle = await window.showDirectoryPicker({ id: 'sounds-picker', mode: 'read' });
            const opts = [];
            for await (const entry of dirHandle.values()) {
                if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.mp3')) {
                    const file = await entry.getFile();
                    const url = URL.createObjectURL(file);
                    const label = entry.name.replace(/\.[^/.]+$/, '');
                    opts.push({ url, label });
                }
            }
            if (!opts.length) {
                this.showNoSoundsOption('klasörde mp3 yok');
                return;
            }
            this.alarmToneSelect.innerHTML = '';
            opts.forEach(o => {
                const opt = document.createElement('option');
                opt.value = `url:${o.url}`;
                opt.textContent = o.label;
                this.alarmToneSelect.appendChild(opt);
            });
            // ilkini seç ve önizle
            this.alarmToneSelect.selectedIndex = 0;
            this.previewAndSaveTone();
        } catch (e) {
            console.warn('Klasör seçimi iptal/başarısız', e);
        }
    }

    playAudioUrl(url, volume = 1.0, ignoreMute = false) {
        if (!ignoreMute && !this.soundEnabled) return;
        const audio = new Audio(url);
        audio.volume = Math.max(0, Math.min(1, volume));
        audio.play();
    }

    // Dosya yükleme ve localStorage üzerinden çalma kaldırıldı

    startTimer() {
        if (this.isRunning) return;
        
        this.sittingTime = parseInt(this.sittingTimeInput.value);
        this.standingTime = parseInt(this.standingTimeInput.value);
        
        this.isRunning = true;
        this.isSitting = true;
        this.currentTime = 0;
        this.totalTime = this.sittingTime * 60;
        this.endTimestampMs = Date.now() + this.totalTime * 1000;
        this.reminderCount = 0;
        
        this.showTimer();
        this.updateTimerDisplay();
        this.startTimerInterval();
        this.statusValue.textContent = this.getTranslation('status.sitting');
        
        this.playSound('start');
    }

    showTimer() {
        this.settingsPanel.style.display = 'none';
        this.timerDisplay.style.display = 'block';
        this.actionButtons.style.display = 'flex';
        this.currentStatus.textContent = this.getTranslation('status.sitting');
    }

    startTimerInterval() {
        this.clearTimerInterval();
        this.scheduleTick();
    }

    clearTimerInterval() {
        if (this.timerInterval) {
            clearTimeout(this.timerInterval);
            this.timerInterval = null;
        }
    }

    scheduleTick() {
        if (!this.isRunning || this.endTimestampMs == null) return;
        const now = Date.now();
        const remainingMs = Math.max(0, this.endTimestampMs - now);
        const remainingSeconds = Math.ceil(remainingMs / 1000);
        this.currentTime = Math.max(0, this.totalTime - remainingSeconds);
        this.updateTimerDisplay();
        if (remainingMs <= 0) {
            this.timerFinished();
            return;
        }
        const visible = !document.hidden;
        const delay = visible ? 250 : 5000; // arka planda daha seyrek kontrol
        this.timerInterval = setTimeout(() => this.scheduleTick(), delay);
    }

    updateTimerDisplay() {
        const remaining = Math.max(0, this.totalTime - this.currentTime);
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;
        
        this.timerText.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const progress = (this.currentTime / this.totalTime) * 100;
        this.timerProgress.style.setProperty('--progress', `${progress}%`);
    }

    timerFinished() {
        this.clearTimerInterval();
        
        if (this.isSitting) {
            // Oturma süresi bitti, ayağa kalkma zamanı
            this.currentStatus.textContent = this.getTranslation('status.standNow');
            this.statusValue.textContent = this.getTranslation('status.standNow').replace('!', '');
            this.playSelectedTone();
            this.startReminderSystem();
        } else {
            // Ayakta durma süresi bitti, oturma zamanı
            this.currentStatus.textContent = this.getTranslation('status.sitNow');
            this.statusValue.textContent = this.getTranslation('status.sitNow').replace('!', '');
            this.playSelectedTone();
            this.startReminderSystem();
        }
        this.startVisualAlert();
    }

    startReminderSystem() {
        // Önce varsa mevcut interval'i temizle
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
            this.reminderInterval = null;
        }
        
        this.reminderCount = 0;
        const intervalTime = 15000; // her iki modda 15sn
        const maxReminders = !this.isSitting ? 30 : 10;
        
        this.reminderInterval = setInterval(() => {
            if (this.reminderCount >= maxReminders) {
                clearInterval(this.reminderInterval);
                this.reminderInterval = null;
                this.statusValue.textContent = this.getTranslation('status.waiting');
                this.stopVisualAlert();
                return;
            }
            
            this.reminderCount++;
            // Seçili tonu çal (her 15sn)
            this.playSelectedTone();
            // Görsel uyarı sürsün
        }, intervalTime);
    }

    standUp() {
        if (!this.isRunning || !this.isSitting) return;
        
        this.clearTimerInterval();
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
            this.reminderInterval = null;
        }
        this.stopVisualAlert();
        
        this.isSitting = false;
        this.currentTime = 0;
        this.totalTime = this.standingTime * 60;
        this.endTimestampMs = Date.now() + this.totalTime * 1000;
        this.reminderCount = 0;
        
        this.currentStatus.textContent = this.getTranslation('status.standing');
        this.statusValue.textContent = this.getTranslation('status.standing');
        this.startTimerInterval();
        this.playSound('action');
    }

    sitDown() {
        if (!this.isRunning || this.isSitting) return;
        
        this.clearTimerInterval();
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
            this.reminderInterval = null;
        }
        this.stopVisualAlert();
        
        this.isSitting = true;
        this.currentTime = 0;
        this.totalTime = this.sittingTime * 60;
        this.endTimestampMs = Date.now() + this.totalTime * 1000;
        this.reminderCount = 0;
        
        this.currentStatus.textContent = this.getTranslation('status.sitting');
        this.statusValue.textContent = this.getTranslation('status.sitting');
        this.startTimerInterval();
        this.playSound('action');
    }

    restart() {
        this.stopTimer();
        this.resetToDefault();
        this.playSound('restart');
    }

    stopTimer() {
        this.isRunning = false;
        this.clearTimerInterval();
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
            this.reminderInterval = null;
        }
        this.stopVisualAlert();
        if (this.isClockFullscreen) this.toggleClockFullscreen();
        
        this.settingsPanel.style.display = 'block';
        this.timerDisplay.style.display = 'none';
        this.actionButtons.style.display = 'none';
        this.statusValue.textContent = this.getTranslation('status.waiting');
    }

    onVisibilityChange() {
        if (!this.isRunning) return;
        // Görünür olduğunda hemen senkronize et
        this.scheduleTick();
    }

    resetToDefault() {
        this.sittingTimeInput.value = 20;
        this.standingTimeInput.value = 10;
        this.sittingTime = 20;
        this.standingTime = 10;
        this.currentTime = 0;
        this.totalTime = 0;
        this.reminderCount = 0;
        this.isSitting = true;
    }

    playSound(type) {
        // Ses modu değişim sesleri her zaman çalmalı
        if (!this.soundEnabled && type !== 'mode-on' && type !== 'mode-off') return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        let frequency, duration, volume;
        
        switch(type) {
            case 'start':
                frequency = 800;
                duration = 0.3;
                volume = 0.3;
                break;
            case 'stand-up':
                this.playSelectedTone();
                return;
            case 'sit-down':
                this.playSelectedTone();
                return;
            case 'reminder':
                // Bip-bip sesi
                this.playToneSequence(audioContext, [1200, 1200], [0.1, 0.1], 0.2);
                return;
            case 'action':
                frequency = 900;
                duration = 0.2;
                volume = 0.3;
                break;
            case 'mode-on':
                // Yükselen ses - iki ton
                this.playToneSequence(audioContext, [400, 600], [0.2, 0.2], 0.3);
                return;
            case 'mode-off':
                // Alçalan ses - iki ton
                this.playToneSequence(audioContext, [600, 400], [0.2, 0.2], 0.3);
                return;
            case 'restart':
                frequency = 700;
                duration = 0.3;
                volume = 0.3;
                break;
            default:
                frequency = 800;
                duration = 0.2;
                volume = 0.2;
        }
        
        if (type !== 'mode-on' && type !== 'mode-off') {
            oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        }
        
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.01);
        gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    }

    playToneSequence(audioContext, frequencies, durations, volume) {
        let currentTime = audioContext.currentTime;
        
        frequencies.forEach((freq, index) => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(freq, currentTime);
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0, currentTime);
            gainNode.gain.linearRampToValueAtTime(volume, currentTime + 0.01);
            gainNode.gain.linearRampToValueAtTime(0, currentTime + durations[index]);
            
            oscillator.start(currentTime);
            oscillator.stop(currentTime + durations[index]);
            
            currentTime += durations[index] + 0.05; // 50ms pause between tones
        });
    }

    playMelody(name, masterVolume = 0.35, ignoreMute = false) {
        if (!ignoreMute && !this.soundEnabled) return;
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const sequences = {
            // Yumuşak çan arpeji (C majör)
            melody1: [
                { freq: [523.25], dur: 0.18, type: 'sine' },
                { freq: [659.25], dur: 0.18, type: 'sine' },
                { freq: [783.99], dur: 0.22, type: 'triangle' },
                { freq: [1046.5], dur: 0.28, type: 'sine' }
            ],
            // İki sesli nazik chime (akoru tutarak)
            melody2: [
                { freq: [523.25, 659.25], dur: 0.22, type: 'sine' },
                { freq: [659.25, 783.99], dur: 0.28, type: 'triangle' }
            ],
            // Yükselen üçleme + çözülme
            melody3: [
                { freq: [587.33], dur: 0.16, type: 'sine' },
                { freq: [739.99], dur: 0.16, type: 'sine' },
                { freq: [880.0], dur: 0.2, type: 'triangle' },
                { freq: [659.25], dur: 0.24, type: 'sine' }
            ],
            // Cam çanı hissi (yüksek harmonikler)
            melody4: [
                { freq: [880.0], dur: 0.18, type: 'triangle' },
                { freq: [987.77], dur: 0.18, type: 'triangle' },
                { freq: [1174.66], dur: 0.22, type: 'sine' }
            ],
            // Akor → arpej çözüm (F majör)
            melody5: [
                { freq: [698.46, 880.0], dur: 0.22, type: 'sine' },
                { freq: [880.0], dur: 0.18, type: 'triangle' },
                { freq: [1046.5], dur: 0.24, type: 'sine' }
            ],
            // Minimal iki darbeli chime
            melody6: [
                { freq: [659.25], dur: 0.2, type: 'sine' },
                { freq: [987.77], dur: 0.28, type: 'triangle' }
            ]
        };
        const steps = sequences[name] || sequences.melody1;
        this.playAdvancedSequence(audioContext, steps, masterVolume);
    }

    playAdvancedSequence(audioContext, steps, masterVolume) {
        let t = audioContext.currentTime;
        const masterGain = audioContext.createGain();
        masterGain.gain.setValueAtTime(masterVolume, t);
        masterGain.connect(audioContext.destination);

        const ADSR = { attack: 0.01, decay: 0.06, sustain: 0.7, release: 0.12 };

        steps.forEach(step => {
            const freqs = Array.isArray(step.freq) ? step.freq : [step.freq];
            const duration = step.dur;
            const type = step.type || 'sine';

            freqs.forEach((f, i) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(f, t);

                // Kibar harmonik için akor içindeki ikinci sese hafif detune
                if (i === 1) {
                    osc.detune.setValueAtTime(8, t); // cent
                }

                osc.connect(gain);
                gain.connect(masterGain);

                // ADSR zarfı
                const a = ADSR.attack;
                const d = ADSR.decay;
                const s = ADSR.sustain;
                const r = ADSR.release;

                gain.gain.setValueAtTime(0.0001, t);
                gain.gain.linearRampToValueAtTime(1.0, t + a);
                gain.gain.linearRampToValueAtTime(s, t + a + d);
                // release
                gain.gain.setTargetAtTime(0.0001, t + duration, r);

                osc.start(t);
                osc.stop(t + duration + r + 0.02);
            });

            t += duration + 0.04; // adımlar arasında kısa boşluk
        });
    }

    startVisualAlert() {
        if (this.isAlertActive) return;
        this.isAlertActive = true;
        document.body.classList.add('alert-breathing');
    }

    stopVisualAlert() {
        if (!this.isAlertActive) return;
        this.isAlertActive = false;
        document.body.classList.remove('alert-breathing');
    }

    saveSettings() {
        const settings = {
            sittingTime: this.sittingTime,
            standingTime: this.standingTime,
            soundEnabled: this.soundEnabled,
            isDarkTheme: document.body.classList.contains('dark-theme'),
            alarmTone: this.getSelectedTone(),
            lang: this.lang || 'en'
        };
        localStorage.setItem('healthTimerSettings', JSON.stringify(settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('healthTimerSettings');
        if (saved) {
            const settings = JSON.parse(saved);
            this.sittingTime = settings.sittingTime || 20;
            this.standingTime = settings.standingTime || 10;
            this.soundEnabled = settings.soundEnabled !== false;
            if (settings.alarmTone && this.alarmToneSelect) {
                this.alarmToneSelect.value = settings.alarmTone;
            }
            
            if (settings.isDarkTheme) {
                document.body.classList.add('dark-theme');
                this.themeToggle.querySelector('.theme-icon').textContent = '☀️';
            }
            
            this.sittingTimeInput.value = this.sittingTime;
            this.standingTimeInput.value = this.standingTime;
            this.soundIcon.textContent = this.soundEnabled ? '🔊' : '🔇';
            this.soundText.textContent = this.soundEnabled ? 'Ses Açık' : 'Ses Kapalı';
            this.soundStatus.textContent = this.soundEnabled ? 'Açık' : 'Kapalı';
            if (settings.alarmTone && this.alarmToneSelect) {
                this.alarmToneSelect.value = settings.alarmTone;
            }
            const lang = settings.lang || 'en';
            this.initI18n();
            this.setLanguage(lang);
        } else {
            this.initI18n();
            this.setLanguage('en');
        }
    }

    // Help modal controls
    openHelp() {
        if (!this.helpModal) return;
        this.helpModal.classList.add('show');
        this.helpModal.setAttribute('aria-hidden', 'false');
    }
    closeHelp() {
        if (!this.helpModal) return;
        this.helpModal.classList.remove('show');
        this.helpModal.setAttribute('aria-hidden', 'true');
    }

    // I18N
    initI18n() {
        this.translations = {
            en: {
                'app.title': 'Desk Health Timer',
                'settings.title': 'Settings',
                'settings.sitting': 'Sitting Time (minutes):',
                'settings.standing': 'Standing Time (minutes):',
                'settings.tone': 'Notification Tone:',
                'buttons.start': 'Start',
                'buttons.stand': 'I Stood Up',
                'buttons.sit': 'I Sat Down',
                'buttons.soundOn': 'Sound On',
                'buttons.soundOff': 'Sound Off',
                'buttons.restart': 'Restart',
                'labels.status': 'Status:',
                'labels.sound': 'Sound:',
                'status.waiting': 'Waiting',
                'status.sitting': 'Sitting Time',
                'status.standing': 'Standing Time',
                'status.standNow': 'Time to Stand Up!',
                'status.sitNow': 'Time to Sit Down!',
                'help.title': 'How to Use?',
                'help.items.1': 'Set sitting/standing durations and click Start.',
                'help.items.2': 'When time is up, your selected tone plays and the screen flashes red.',
                'help.items.3': 'Use the buttons to confirm: I Stood Up / I Sat Down.',
                'help.items.4': 'If you do not confirm, the reminder will repeat periodically.',
                'help.items.5': 'Use the sound button to toggle sound.',
                'help.items.6': 'Click the clock to toggle fullscreen clock.',
                'help.items.7': 'Click the countdown to toggle fullscreen timer.',
                'help.items.8': 'Use the theme icon to switch light/dark.',
                'help.items.9': 'Change language using flags at the top. Default is English.'
            },
            tr: {
                'app.title': 'Masa Başı Sağlık Zamanlayıcısı',
                'settings.title': 'Ayarlar',
                'settings.sitting': 'Oturma Süresi (dakika):',
                'settings.standing': 'Ayakta Durma Süresi (dakika):',
                'settings.tone': 'Bildirim Tonu:',
                'buttons.start': 'Çalışmayı Başlat',
                'buttons.stand': 'Ayağa Kalktım',
                'buttons.sit': 'Oturdum',
                'buttons.soundOn': 'Ses Açık',
                'buttons.soundOff': 'Ses Kapalı',
                'buttons.restart': 'Yeniden Başlat',
                'labels.status': 'Durum:',
                'labels.sound': 'Ses:',
                'status.waiting': 'Beklemede',
                'status.sitting': 'Oturma Zamanı',
                'status.standing': 'Ayakta Durma Zamanı',
                'status.standNow': 'Ayağa Kalkma Zamanı!',
                'status.sitNow': 'Oturma Zamanı!',
                'help.title': 'Nasıl Kullanılır?',
                'help.items.1': 'Oturma ve ayakta durma sürelerini ayarlayıp Çalışmayı Başlat\'a tıklayın.',
                'help.items.2': 'Süre dolunca seçtiğiniz ton çalar ve ekran kırmızı yanıp söner.',
                'help.items.3': 'Uygun butona tıklayıp onaylayın: Ayağa Kalktım / Oturdum.',
                'help.items.4': 'Onay vermezseniz hatırlatma belirli aralıklarla tekrarlar.',
                'help.items.5': 'Ses butonuyla sesi açıp kapatabilirsiniz.',
                'help.items.6': 'Saat alanına tıklayarak tam ekran yapabilirsiniz.',
                'help.items.7': 'Geri sayım alanına tıklayarak tam ekran aç/kapat yapabilirsiniz.',
                'help.items.8': 'Tema simgesiyle koyu/açık tema arasında geçiş yapabilirsiniz.',
                'help.items.9': 'Üstteki bayraklardan dili değiştirebilirsiniz. Varsayılan dil İngilizce\'dir.'
            }
        };
        // Additional languages (basic UI strings)
        this.translations.az = {
            'app.title': 'Masaüstü Sağlamlıq Taymeri',
            'settings.title': 'Tənzimləmələr',
            'settings.sitting': 'Oturma müddəti (dəqiqə):',
            'settings.standing': 'Ayaqüstə müddəti (dəqiqə):',
            'settings.tone': 'Bildiriş səsi:',
            'buttons.start': 'Başlat',
            'buttons.stand': 'Ayağa qalxdım',
            'buttons.sit': 'Oturdum',
            'buttons.soundOn': 'Səs açıq',
            'buttons.soundOff': 'Səs bağlı',
            'buttons.restart': 'Yenidən başlat',
            'labels.status': 'Vəziyyət:',
            'labels.sound': 'Səs:',
            'status.waiting': 'Gözləmədə',
            'status.sitting': 'Oturma zamanı',
            'status.standing': 'Ayaqüstə zamanı',
            'status.standNow': 'Ayağa qalxma vaxtı!',
            'status.sitNow': 'Oturma vaxtı!',
            'help.title': 'Necə istifadə etməli?',
            'help.items.1': 'Müddətləri seçin və Başlat düyməsinə basın.',
            'help.items.2': 'Vaxt bitdikdə səs çalar və ekran qırmızı yanıb-sönər.',
            'help.items.3': 'Düymələrlə təsdiq edin: Ayağa qalxdım / Oturdum.',
            'help.items.4': 'Təsdiq etməsəniz, xatırlatma təkrarlanacaq.',
            'help.items.5': 'Səs düyməsilə səsi dəyişin.',
            'help.items.6': 'Saatı tam ekran açmaq üçün saatı klikləyin.',
            'help.items.7': 'Taymeri tam ekran açmaq üçün taymeri klikləyin.',
            'help.items.8': 'Tema ikonuyla işıq/qara rejimi dəyişin.',
            'help.items.9': 'Yuxarıdakı bayraqlarla dili dəyişin.'
        };
        this.translations.zh = {
            'app.title': '桌面健康计时器',
            'settings.title': '设置',
            'settings.sitting': '坐姿时间（分钟）：',
            'settings.standing': '站立时间（分钟）：',
            'settings.tone': '提示音：',
            'buttons.start': '开始',
            'buttons.stand': '我已站起',
            'buttons.sit': '我已坐下',
            'buttons.soundOn': '声音开',
            'buttons.soundOff': '声音关',
            'buttons.restart': '重新开始',
            'labels.status': '状态：',
            'labels.sound': '声音：',
            'status.waiting': '等待中',
            'status.sitting': '坐姿时间',
            'status.standing': '站立时间',
            'status.standNow': '请站立！',
            'status.sitNow': '请坐下！',
            'help.title': '如何使用？',
            'help.items.1': '设置坐/站时间并点击开始。',
            'help.items.2': '时间到会播放提示音并闪烁红色。',
            'help.items.3': '用按钮确认：我已站起 / 我已坐下。',
            'help.items.4': '未确认则会定期重复提醒。',
            'help.items.5': '可切换声音开关。',
            'help.items.6': '点击时钟全屏显示。',
            'help.items.7': '点击倒计时全屏显示。',
            'help.items.8': '切换明/暗主题。',
            'help.items.9': '顶部旗帜切换语言。'
        };
        this.translations.de = {
            'app.title': 'Schreibtisch-Gesundheits-Timer',
            'settings.title': 'Einstellungen',
            'settings.sitting': 'Sitzzeit (Minuten):',
            'settings.standing': 'Stehzeit (Minuten):',
            'settings.tone': 'Hinweiston:',
            'buttons.start': 'Start',
            'buttons.stand': 'Ich bin aufgestanden',
            'buttons.sit': 'Ich habe mich gesetzt',
            'buttons.soundOn': 'Ton an',
            'buttons.soundOff': 'Ton aus',
            'buttons.restart': 'Neu starten',
            'labels.status': 'Status:',
            'labels.sound': 'Ton:',
            'status.waiting': 'Warten',
            'status.sitting': 'Sitzzeit',
            'status.standing': 'Stehzeit',
            'status.standNow': 'Zeit aufzustehen!',
            'status.sitNow': 'Zeit, sich zu setzen!',
            'help.title': 'So funktioniert’s',
            'help.items.1': 'Zeiten einstellen und Start drücken.',
            'help.items.2': 'Wenn die Zeit abläuft, ertönt ein Ton und der Bildschirm blinkt rot.',
            'help.items.3': 'Mit den Tasten bestätigen: Aufgestanden / Gesetzt.',
            'help.items.4': 'Ohne Bestätigung wird regelmäßig erinnert.',
            'help.items.5': 'Ton ein/aus schalten.',
            'help.items.6': 'Auf die Uhr klicken für Vollbild.',
            'help.items.7': 'Auf den Timer klicken für Vollbild.',
            'help.items.8': 'Helles/Dunkles Theme umschalten.',
            'help.items.9': 'Sprache über Flaggen wechseln.'
        };
        this.translations.ru = {
            'app.title': 'Таймер здоровья за столом',
            'settings.title': 'Настройки',
            'settings.sitting': 'Время сидя (минуты):',
            'settings.standing': 'Время стоя (минуты):',
            'settings.tone': 'Звук уведомления:',
            'buttons.start': 'Старт',
            'buttons.stand': 'Я встал',
            'buttons.sit': 'Я сел',
            'buttons.soundOn': 'Звук вкл',
            'buttons.soundOff': 'Звук выкл',
            'buttons.restart': 'Перезапуск',
            'labels.status': 'Статус:',
            'labels.sound': 'Звук:',
            'status.waiting': 'Ожидание',
            'status.sitting': 'Время сидя',
            'status.standing': 'Время стоя',
            'status.standNow': 'Пора встать!',
            'status.sitNow': 'Пора сесть!',
            'help.title': 'Как пользоваться?',
            'help.items.1': 'Выберите длительности и нажмите Старт.',
            'help.items.2': 'По окончании прозвучит тон и экран моргнёт красным.',
            'help.items.3': 'Подтвердите кнопками: Я встал / Я сел.',
            'help.items.4': 'Без подтверждения напоминания повторяются.',
            'help.items.5': 'Переключайте звук кнопкой.',
            'help.items.6': 'Кликните на часы для полноэкранного режима.',
            'help.items.7': 'Кликните на таймер для полноэкранного режима.',
            'help.items.8': 'Переключайте светлую/тёмную тему.',
            'help.items.9': 'Меняйте язык флагами сверху.'
        };
        this.translations.ko = {
            'app.title': '데스크 헬스 타이머',
            'settings.title': '설정',
            'settings.sitting': '앉기 시간(분):',
            'settings.standing': '서 있기 시간(분):',
            'settings.tone': '알림음:',
            'buttons.start': '시작',
            'buttons.stand': '일어났습니다',
            'buttons.sit': '앉았습니다',
            'buttons.soundOn': '소리 켜기',
            'buttons.soundOff': '소리 끄기',
            'buttons.restart': '재시작',
            'labels.status': '상태:',
            'labels.sound': '소리:',
            'status.waiting': '대기 중',
            'status.sitting': '앉기 시간',
            'status.standing': '서 있기 시간',
            'status.standNow': '일어날 시간!',
            'status.sitNow': '앉을 시간!',
            'help.title': '사용 방법',
            'help.items.1': '시간 설정 후 시작을 누르세요.',
            'help.items.2': '시간이 끝나면 소리와 빨간 점멸이 표시됩니다.',
            'help.items.3': '버튼으로 확인: 일어났습니다 / 앉았습니다.',
            'help.items.4': '확인하지 않으면 주기적으로 다시 알립니다.',
            'help.items.5': '소리 버튼으로 소리를 켜고 끌 수 있습니다.',
            'help.items.6': '시계를 클릭해 전체 화면으로.',
            'help.items.7': '타이머를 클릭해 전체 화면으로.',
            'help.items.8': '라이트/다크 테마 전환.',
            'help.items.9': '상단 깃발로 언어를 변경.'
        };
        this.translations.ja = {
            'app.title': 'デスクヘルス・タイマー',
            'settings.title': '設定',
            'settings.sitting': '着席時間（分）:',
            'settings.standing': '立ち時間（分）:',
            'settings.tone': '通知音:',
            'buttons.start': '開始',
            'buttons.stand': '立ちました',
            'buttons.sit': '座りました',
            'buttons.soundOn': '音オン',
            'buttons.soundOff': '音オフ',
            'buttons.restart': '再起動',
            'labels.status': '状態:',
            'labels.sound': '音:',
            'status.waiting': '待機中',
            'status.sitting': '着席時間',
            'status.standing': '立ち時間',
            'status.standNow': '立つ時間です！',
            'status.sitNow': '座る時間です！',
            'help.title': '使い方',
            'help.items.1': '時間を設定し、開始をクリック。',
            'help.items.2': '時間になると音が鳴り、赤く点滅します。',
            'help.items.3': 'ボタンで確認：立ちました／座りました。',
            'help.items.4': '確認しないと定期的にリマインドします。',
            'help.items.5': '音ボタンで切り替え。',
            'help.items.6': '時計クリックで全画面。',
            'help.items.7': 'タイマークリックで全画面。',
            'help.items.8': 'ライト／ダーク切替。',
            'help.items.9': '上部の旗で言語変更。'
        };
        this.translations.es = {
            'app.title': 'Temporizador de Salud de Escritorio',
            'settings.title': 'Ajustes',
            'settings.sitting': 'Tiempo sentado (minutos):',
            'settings.standing': 'Tiempo de pie (minutos):',
            'settings.tone': 'Tono de aviso:',
            'buttons.start': 'Iniciar',
            'buttons.stand': 'Me he levantado',
            'buttons.sit': 'Me he sentado',
            'buttons.soundOn': 'Sonido activado',
            'buttons.soundOff': 'Sonido desactivado',
            'buttons.restart': 'Reiniciar',
            'labels.status': 'Estado:',
            'labels.sound': 'Sonido:',
            'status.waiting': 'En espera',
            'status.sitting': 'Tiempo sentado',
            'status.standing': 'Tiempo de pie',
            'status.standNow': '¡Hora de levantarse!',
            'status.sitNow': '¡Hora de sentarse!',
            'help.title': 'Cómo usar',
            'help.items.1': 'Ajusta los tiempos y pulsa Iniciar.',
            'help.items.2': 'Al finalizar suena un tono y la pantalla parpadea en rojo.',
            'help.items.3': 'Confirma con los botones: Me he levantado / Me he sentado.',
            'help.items.4': 'Sin confirmación, se repetirá periódicamente.',
            'help.items.5': 'Cambia el sonido con el botón.',
            'help.items.6': 'Haz clic en el reloj para pantalla completa.',
            'help.items.7': 'Haz clic en el temporizador para pantalla completa.',
            'help.items.8': 'Cambia entre tema claro/oscuro.',
            'help.items.9': 'Cambia el idioma con las banderas.'
        };
        this.translations.ar = {
            'app.title': 'مؤقت صحة المكتب',
            'settings.title': 'الإعدادات',
            'settings.sitting': 'وقت الجلوس (دقائق):',
            'settings.standing': 'وقت الوقوف (دقائق):',
            'settings.tone': 'نغمة الإشعار:',
            'buttons.start': 'ابدأ',
            'buttons.stand': 'لقد وقفت',
            'buttons.sit': 'لقد جلست',
            'buttons.soundOn': 'الصوت تشغيل',
            'buttons.soundOff': 'الصوت إيقاف',
            'buttons.restart': 'إعادة التشغيل',
            'labels.status': 'الحالة:',
            'labels.sound': 'الصوت:',
            'status.waiting': 'بانتظار',
            'status.sitting': 'وقت الجلوس',
            'status.standing': 'وقت الوقوف',
            'status.standNow': 'حان وقت الوقوف!',
            'status.sitNow': 'حان وقت الجلوس!',
            'help.title': 'كيفية الاستخدام',
            'help.items.1': 'اضبط الأوقات واضغط ابدأ.',
            'help.items.2': 'عند الانتهاء يصدر صوت وتومض الشاشة باللون الأحمر.',
            'help.items.3': 'أكد بالزرين: لقد وقفت / لقد جلست.',
            'help.items.4': 'بدون تأكيد ستتكرر التذكيرات دورياً.',
            'help.items.5': 'بدّل الصوت باستخدام الزر.',
            'help.items.6': 'انقر الساعة لملء الشاشة.',
            'help.items.7': 'انقر المؤقت لملء الشاشة.',
            'help.items.8': 'بدّل بين السمة الفاتحة والداكنة.',
            'help.items.9': 'بدّل اللغة عبر الأعلام.'
        };
        this.translations.hi = {
            'app.title': 'डेस्क हेल्थ टाइमर',
            'settings.title': 'सेटिंग्स',
            'settings.sitting': 'बैठने का समय (मिनट):',
            'settings.standing': 'खड़े रहने का समय (मिनट):',
            'settings.tone': 'सूचना ध्वनि:',
            'buttons.start': 'शुरू करें',
            'buttons.stand': 'मैं खड़ा हुआ',
            'buttons.sit': 'मैं बैठा',
            'buttons.soundOn': 'ध्वनि चालू',
            'buttons.soundOff': 'ध्वनि बंद',
            'buttons.restart': 'पुनः प्रारंभ',
            'labels.status': 'स्थिति:',
            'labels.sound': 'ध्वनि:',
            'status.waiting': 'प्रतीक्षा में',
            'status.sitting': 'बैठने का समय',
            'status.standing': 'खड़े रहने का समय',
            'status.standNow': 'खड़े होने का समय!',
            'status.sitNow': 'बैठने का समय!',
            'help.title': 'कैसे उपयोग करें?',
            'help.items.1': 'समय सेट करें और शुरू करें दबाएँ।',
            'help.items.2': 'समय पूरा होने पर ध्वनि बजेगी और स्क्रीन लाल चमकेगी।',
            'help.items.3': 'बटनों से पुष्टि करें: मैं खड़ा हुआ / मैं बैठा।',
            'help.items.4': 'बिना पुष्टि के रिमाइंडर दोहराए जाएँगे।',
            'help.items.5': 'ध्वनि बटन से ध्वनि बदलें।',
            'help.items.6': 'घड़ी पर क्लिक कर फुल स्क्रीन।',
            'help.items.7': 'टाइमर पर क्लिक कर फुल स्क्रीन।',
            'help.items.8': 'लाइट/डार्क थीम बदलें।',
            'help.items.9': 'ऊपर के झंडों से भाषा बदलें।'
        };
    }

    getTranslation(key) {
        const dict = this.translations[this.lang] || {};
        return dict[key] || (this.translations.en[key] || key);
    }

    setLanguage(lang) {
        this.lang = lang || 'en';
        const dict = this.translations[this.lang] || {};
        document.querySelectorAll('[data-i18n]').forEach(node => {
            const key = node.getAttribute('data-i18n');
            const value = dict[key] || (this.translations.en[key] || node.textContent);
            if (node.id === 'alarmTone') return; // select options handled elsewhere
            node.textContent = value;
        });
        // Update dynamic labels
        if (!this.isRunning) {
            this.statusValue.textContent = (dict['status.waiting'] || this.translations.en['status.waiting']);
        }
        this.soundText.textContent = this.soundEnabled ? (dict['buttons.soundOn'] || this.translations.en['buttons.soundOn']) : (dict['buttons.soundOff'] || this.translations.en['buttons.soundOff']);
        const onOff = {
            en: ['On','Off'], tr: ['Açık','Kapalı'], az: ['Açıq','Bağlı'], zh: ['开','关'], de: ['An','Aus'], ru: ['Вкл','Выкл'], ko: ['켜짐','꺼짐'], ja: ['オン','オフ'], es: ['Activado','Desactivado'], ar: ['تشغيل','إيقاف'], hi: ['चालू','बंद']
        };
        const pair = onOff[this.lang] || onOff.en;
        this.soundStatus.textContent = this.soundEnabled ? pair[0] : pair[1];

        // Flag active state
        if (this.langSwitch) {
            this.langSwitch.querySelectorAll('.flag').forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-lang') === this.lang));
        }
        if (this.langPanel) {
            this.langPanel.querySelectorAll('.flag-img').forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-lang') === this.lang));
        }
        this.saveSettings();
    }

    setLangPanelOpen(open) {
        if (!this.langPanel || !this.langTrigger) return;
        this.langPanel.classList.toggle('open', open);
        this.langPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
        this.langTrigger.classList.toggle('rotated', open);
        if (open) {
            // Tetikçinin hemen altına hizala
            const trg = this.langTrigger.getBoundingClientRect();
            // Panel genişliği: sabit CSS genişliği veya ölçüm
            const rect = this.langPanel.getBoundingClientRect();
            const panelWidth = rect.width || 64;
            let left = Math.round(trg.left + (trg.width / 2) - (panelWidth / 2) + 2); // +2px -> toplam 4px sola
            const top = Math.round(trg.bottom + 8);
            // Ekran taşmasını engelle
            const margin = 8;
            left = Math.max(margin, Math.min(left, window.innerWidth - panelWidth - margin));
            this.langPanel.style.left = left + 'px';
            this.langPanel.style.top = top + 'px';
        }
    }
}

// Uygulamayı başlat
document.addEventListener('DOMContentLoaded', () => {
    new HealthTimer();
});

// Sayfa kapatılırken ayarları kaydet
window.addEventListener('beforeunload', () => {
    if (window.healthTimer) {
        window.healthTimer.saveSettings();
    }
});
