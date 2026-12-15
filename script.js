document.addEventListener('DOMContentLoaded', () => {
    const preloader = document.getElementById('preloader');
    setTimeout(() => {
        preloader.classList.add('hidden');
    }, 850);

    const STORAGE_KEY_PLAYLISTS = 'sonicflow_playlists_v1';
    const STORAGE_KEY_TRACKS = 'sonicflow_tracks_v1';
    const STORAGE_KEY_SETTINGS = 'sonicflow_settings_v1';

    const coverArtPool = [
        'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&q=80'
    ];

    const defaultPlaylists = [
        { id: 'pl-1', name: 'Deep Focus', description: 'Minimal electronic textures and steady tempo' },
        { id: 'pl-2', name: 'Midnight Drive', description: 'Low-end synth grooves and atmospheric pads' },
        { id: 'pl-3', name: 'Studio Sessions', description: 'Arpeggios, pulse sequences, and crisp leads' }
    ];

    let playlists = [];
    let tracks = [];
    let currentView = { type: 'nav', value: 'all' };
    let viewMode = 'list';
    let currentTrackId = null;
    let isPlaying = false;
    let isShuffle = false;
    let isRepeat = false;
    let searchQuery = '';
    let trackToAssignId = null;

    const speedSteps = [0.75, 1.0, 1.25, 1.5, 2.0];
    let currentSpeedIndex = 1;

    const audioEngine = document.getElementById('audioEngine');
    const tracksWrapper = document.getElementById('tracksWrapper');
    const tracksContainer = document.getElementById('tracksContainer');
    const playlistList = document.getElementById('playlistList');
    const trackCounter = document.getElementById('trackCounter');
    const viewBadge = document.getElementById('viewBadge');
    const viewTitle = document.getElementById('viewTitle');
    const viewSubtitle = document.getElementById('viewSubtitle');
    const heroCover = document.getElementById('heroCover');

    const playerCover = document.getElementById('playerCover');
    const playerTitle = document.getElementById('playerTitle');
    const playerArtist = document.getElementById('playerArtist');
    const playerLikeBtn = document.getElementById('playerLikeBtn');
    const playPauseBtn = document.getElementById('playPauseBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const shuffleBtn = document.getElementById('shuffleBtn');
    const repeatBtn = document.getElementById('repeatBtn');
    const progressBar = document.getElementById('progressBar');
    const currentTimeEl = document.getElementById('currentTimeEl');
    const durationEl = document.getElementById('durationEl');
    const volumeBar = document.getElementById('volumeBar');
    const muteBtn = document.getElementById('muteBtn');
    const speedBtn = document.getElementById('speedBtn');

    const eqToggleBtn = document.getElementById('eqToggleBtn');
    const eqDrawer = document.getElementById('eqDrawer');
    const resetEqBtn = document.getElementById('resetEqBtn');
    const bassSlider = document.getElementById('bassSlider');
    const midSlider = document.getElementById('midSlider');
    const trebleSlider = document.getElementById('trebleSlider');
    const bassVal = document.getElementById('bassVal');
    const midVal = document.getElementById('midVal');
    const trebleVal = document.getElementById('trebleVal');

    const listViewBtn = document.getElementById('listViewBtn');
    const gridViewBtn = document.getElementById('gridViewBtn');
    const resetStorageBtn = document.getElementById('resetStorageBtn');

    const audioUploadInput = document.getElementById('audioUploadInput');
    const dropZone = document.getElementById('dropZone');
    const searchInput = document.getElementById('searchInput');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const createDemoTrackBtn = document.getElementById('createDemoTrackBtn');
    const playAllBtn = document.getElementById('playAllBtn');
    const shuffleAllBtn = document.getElementById('shuffleAllBtn');

    const playlistModal = document.getElementById('playlistModal');
    const openPlaylistModalBtn = document.getElementById('openPlaylistModalBtn');
    const closePlaylistModalBtn = document.getElementById('closePlaylistModalBtn');
    const playlistForm = document.getElementById('playlistForm');
    const savePlaylistBtn = document.getElementById('savePlaylistBtn');

    const assignModal = document.getElementById('assignModal');
    const closeAssignModalBtn = document.getElementById('closeAssignModalBtn');
    const assignPlaylistOptions = document.getElementById('assignPlaylistOptions');
    const toastNotification = document.getElementById('toastNotification');

    let audioCtx = null;
    let analyser = null;
    let dataArray = null;
    let sourceNode = null;
    let bassFilter = null;
    let midFilter = null;
    let trebleFilter = null;
    const canvas = document.getElementById('visualizerCanvas');
    const canvasCtx = canvas.getContext('2d');

    function initAudioGraph() {
        if (audioCtx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
        sourceNode = audioCtx.createMediaElementSource(audioEngine);

        bassFilter = audioCtx.createBiquadFilter();
        bassFilter.type = 'lowshelf';
        bassFilter.frequency.value = 200;
        bassFilter.gain.value = Number(bassSlider.value);

        midFilter = audioCtx.createBiquadFilter();
        midFilter.type = 'peaking';
        midFilter.frequency.value = 1000;
        midFilter.Q.value = 1;
        midFilter.gain.value = Number(midSlider.value);

        trebleFilter = audioCtx.createBiquadFilter();
        trebleFilter.type = 'highshelf';
        trebleFilter.frequency.value = 3200;
        trebleFilter.gain.value = Number(trebleSlider.value);

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;

        sourceNode.connect(bassFilter);
        bassFilter.connect(midFilter);
        midFilter.connect(trebleFilter);
        trebleFilter.connect(analyser);
        analyser.connect(audioCtx.destination);

        dataArray = new Uint8Array(analyser.frequencyBinCount);
        renderVisualizer();
    }

    function renderVisualizer() {
        requestAnimationFrame(renderVisualizer);
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        if (!analyser || !isPlaying) return;
        analyser.getByteFrequencyData(dataArray);

        const barWidth = (canvas.width / dataArray.length) * 1.6;
        let x = 0;

        for (let i = 0; i < dataArray.length; i++) {
            const barHeight = (dataArray[i] / 255) * canvas.height * 0.85;
            const gradient = canvasCtx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
            gradient.addColorStop(0, '#38bdf8');
            gradient.addColorStop(1, '#4f46e5');
            canvasCtx.fillStyle = gradient;
            canvasCtx.fillRect(x, canvas.height - barHeight, barWidth - 3, barHeight);
            x += barWidth;
        }
    }

    function showToast(message) {
        toastNotification.textContent = message;
        toastNotification.classList.add('show');
        setTimeout(() => {
            toastNotification.classList.remove('show');
        }, 2500);
    }

    function formatTime(seconds) {
        if (isNaN(seconds) || seconds < 0) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function generateSynthWavUrl(freqBase, tempo, patternType) {
        const sampleRate = 22050;
        const duration = 14;
        const numSamples = sampleRate * duration;
        const buffer = new ArrayBuffer(44 + numSamples * 2);
        const view = new DataView(buffer);

        const writeString = (offset, str) => {
            for (let i = 0; i < str.length; i++) {
                view.setUint8(offset + i, str.charCodeAt(i));
            }
        };

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + numSamples * 2, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, numSamples * 2, true);

        const patterns = {
            0: [1, 1.25, 1.5, 1.875, 1.5, 1.25],
            1: [1, 1, 1.333, 1.5, 1.333, 1.125],
            2: [1, 1.5, 1.2, 1.8, 1.6, 1.35]
        };
        const notes = patterns[patternType % 3];

        for (let i = 0; i < numSamples; i++) {
            const t = i / sampleRate;
            const step = Math.floor(t * tempo) % notes.length;
            const freq = freqBase * notes[step];
            const phase = (t * tempo) % 1;
            const env = Math.exp(-2.8 * phase);
            const sub = Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.25;
            const lead = Math.sin(2 * Math.PI * freq * t) * 0.38;
            const harm = Math.sin(4 * Math.PI * freq * t) * 0.14;
            const sample = Math.max(-1, Math.min(1, (sub + lead + harm) * env));
            view.setInt16(44 + i * 2, sample * 32767, true);
        }

        const blob = new Blob([buffer], { type: 'audio/wav' });
        return URL.createObjectURL(blob);
    }

    function saveStateToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY_PLAYLISTS, JSON.stringify(playlists));
            const serializableTracks = tracks.map(t => ({
                id: t.id,
                title: t.title,
                artist: t.artist,
                duration: t.duration,
                liked: t.liked,
                playlistId: t.playlistId,
                cover: t.cover,
                addedAt: t.addedAt,
                synthParams: t.synthParams || null,
                isLocalFile: Boolean(t.isLocalFile)
            }));
            localStorage.setItem(STORAGE_KEY_TRACKS, JSON.stringify(serializableTracks));
            localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify({
                viewMode: viewMode,
                theme: document.body.classList.contains('light-theme') ? 'light' : 'dark',
                bass: Number(bassSlider.value),
                mid: Number(midSlider.value),
                treble: Number(trebleSlider.value)
            }));
        } catch (e) {
            showToast('Storage limit reached');
        }
    }

    function createDefaultTracks() {
        const demos = [
            { title: 'Subsurface Signal', artist: 'Kaelen Vance', playlistId: 'pl-1', freq: 196.0, tempo: 2.5, pattern: 0, liked: true },
            { title: 'Highway 404', artist: 'Nora Lindqvist', playlistId: 'pl-2', freq: 220.0, tempo: 3.5, pattern: 1, liked: false },
            { title: 'Modular Sequence 09', artist: 'Devon Brooks', playlistId: 'pl-3', freq: 261.63, tempo: 4.0, pattern: 2, liked: true },
            { title: 'Glass Horizon', artist: 'Sora Takahashi', playlistId: 'pl-1', freq: 246.94, tempo: 2.2, pattern: 1, liked: false },
            { title: 'Afterhours Pulse', artist: 'Tariq Mansoor', playlistId: 'pl-2', freq: 185.0, tempo: 3.8, pattern: 2, liked: true },
            { title: 'Analog Drift', artist: 'Elena Rostova', playlistId: 'pl-3', freq: 293.66, tempo: 3.2, pattern: 0, liked: false },
            { title: 'Cold Current', artist: 'Henrik Solberg', playlistId: 'pl-1', freq: 174.61, tempo: 2.0, pattern: 0, liked: false },
            { title: 'Night Telemetry', artist: 'Mina Cho', playlistId: 'pl-2', freq: 233.08, tempo: 4.2, pattern: 1, liked: true }
        ];

        return demos.map((item, index) => {
            const synthParams = { freq: item.freq, tempo: item.tempo, pattern: item.pattern };
            return {
                id: 'trk-init-' + index,
                title: item.title,
                artist: item.artist,
                url: generateSynthWavUrl(item.freq, item.tempo, item.pattern),
                duration: 14,
                liked: item.liked,
                playlistId: item.playlistId,
                cover: coverArtPool[index % coverArtPool.length],
                addedAt: Date.now() - index * 2000,
                synthParams: synthParams,
                isLocalFile: false
            };
        });
    }

    function loadStateFromStorage() {
        const savedPlaylists = localStorage.getItem(STORAGE_KEY_PLAYLISTS);
        const savedTracks = localStorage.getItem(STORAGE_KEY_TRACKS);
        const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);

        if (savedPlaylists) {
            playlists = JSON.parse(savedPlaylists);
        } else {
            playlists = JSON.parse(JSON.stringify(defaultPlaylists));
        }

        if (savedTracks) {
            const parsed = JSON.parse(savedTracks);
            tracks = parsed
                .filter(t => !t.isLocalFile && t.synthParams)
                .map(t => ({
                    ...t,
                    url: generateSynthWavUrl(t.synthParams.freq, t.synthParams.tempo, t.synthParams.pattern)
                }));
            if (tracks.length === 0) {
                tracks = createDefaultTracks();
            }
        } else {
            tracks = createDefaultTracks();
        }

        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            if (settings.viewMode === 'grid' || settings.viewMode === 'list') {
                setViewMode(settings.viewMode, false);
            }
            if (settings.theme === 'light') {
                document.body.classList.add('light-theme');
                themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
            }
            if (typeof settings.bass === 'number') {
                bassSlider.value = settings.bass;
                bassVal.textContent = `${settings.bass} dB`;
            }
            if (typeof settings.mid === 'number') {
                midSlider.value = settings.mid;
                midVal.textContent = `${settings.mid} dB`;
            }
            if (typeof settings.treble === 'number') {
                trebleSlider.value = settings.treble;
                trebleVal.textContent = `${settings.treble} dB`;
            }
        }

        saveStateToStorage();
    }

    function setViewMode(mode, persist = true) {
        viewMode = mode;
        tracksWrapper.classList.toggle('grid-mode', mode === 'grid');
        listViewBtn.classList.toggle('active', mode === 'list');
        gridViewBtn.classList.toggle('active', mode === 'grid');
        renderTracks();
        if (persist) saveStateToStorage();
    }

    function getFilteredTracks() {
        let list = [...tracks];

        if (currentView.type === 'nav') {
            if (currentView.value === 'favorites') {
                list = list.filter(t => t.liked);
            } else if (currentView.value === 'recent') {
                list = list.sort((a, b) => b.addedAt - a.addedAt).slice(0, 10);
            }
        } else if (currentView.type === 'playlist') {
            list = list.filter(t => t.playlistId === currentView.value);
        }

        if (searchQuery.trim() !== '') {
            const q = searchQuery.toLowerCase();
            list = list.filter(t =>
                t.title.toLowerCase().includes(q) ||
                t.artist.toLowerCase().includes(q)
            );
        }

        return list;
    }

    function renderPlaylists() {
        playlistList.innerHTML = '';
        playlists.forEach(pl => {
            const li = document.createElement('li');
            li.className = 'playlist-item';
            if (currentView.type === 'playlist' && currentView.value === pl.id) {
                li.classList.add('active');
            }

            const count = tracks.filter(t => t.playlistId === pl.id).length;

            li.innerHTML = `
                <span><i class="fa-solid fa-sliders"></i> ${pl.name} (${count})</span>
                <button class="playlist-del-btn" data-id="${pl.id}" title="Delete Playlist">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;

            li.addEventListener('click', (e) => {
                if (e.target.closest('.playlist-del-btn')) {
                    deletePlaylist(pl.id);
                    return;
                }
                setActiveView('playlist', pl.id);
            });

            playlistList.appendChild(li);
        });
    }

    function renderTracks() {
        const filtered = getFilteredTracks();
        trackCounter.textContent = `${filtered.length} Track${filtered.length === 1 ? '' : 's'}`;
        tracksContainer.innerHTML = '';

        if (filtered.length === 0) {
            tracksContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-compact-disc"></i>
                    <p>No tracks found in this view. Upload audio files or generate a synth track.</p>
                </div>
            `;
            return;
        }

        filtered.forEach((track, idx) => {
            const isCurrent = track.id === currentTrackId;
            const plObj = playlists.find(p => p.id === track.playlistId);
            const plName = plObj ? plObj.name : 'Unassigned';

            if (viewMode === 'grid') {
                const card = document.createElement('div');
                card.className = `track-card ${isCurrent ? 'playing' : ''}`;
                card.innerHTML = `
                    <div class="card-cover-wrap">
                        <img src="${track.cover}" alt="" class="card-cover-img">
                        <button class="card-play-overlay" data-play="${track.id}" title="Play Track">
                            <i class="fa-solid ${isCurrent && isPlaying ? 'fa-pause' : 'fa-play'}"></i>
                        </button>
                    </div>
                    <div class="card-meta">
                        <div class="card-title">${track.title}</div>
                        <div class="card-artist">${track.artist}</div>
                    </div>
                    <div class="card-footer">
                        <span class="track-playlist-badge">${plName}</span>
                        <div class="track-actions">
                            <button class="action-icon-btn ${track.liked ? 'liked' : ''}" data-like="${track.id}" title="Favorite">
                                <i class="${track.liked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                            </button>
                            <button class="action-icon-btn" data-assign="${track.id}" title="Add to Playlist">
                                <i class="fa-solid fa-folder-plus"></i>
                            </button>
                            <button class="action-icon-btn delete" data-delete="${track.id}" title="Remove Track">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </div>
                `;
                card.addEventListener('dblclick', () => playTrackById(track.id));
                tracksContainer.appendChild(card);
            } else {
                const row = document.createElement('div');
                row.className = `track-row ${isCurrent ? 'playing' : ''}`;
                row.innerHTML = `
                    <button class="track-num-btn" data-play="${track.id}">
                        ${isCurrent && isPlaying ? '<i class="fa-solid fa-volume-high"></i>' : idx + 1}
                    </button>
                    <div class="track-main-info">
                        <img src="${track.cover}" alt="" class="track-thumb">
                        <span class="track-title-text">${track.title}</span>
                    </div>
                    <span class="track-artist-text">${track.artist}</span>
                    <div class="track-playlist-cell">
                        <span class="track-playlist-badge">${plName}</span>
                    </div>
                    <span class="track-duration-text">${formatTime(track.duration)}</span>
                    <div class="track-actions">
                        <button class="action-icon-btn ${track.liked ? 'liked' : ''}" data-like="${track.id}" title="Favorite">
                            <i class="${track.liked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                        </button>
                        <button class="action-icon-btn" data-assign="${track.id}" title="Add to Playlist">
                            <i class="fa-solid fa-folder-plus"></i>
                        </button>
                        <button class="action-icon-btn delete" data-delete="${track.id}" title="Remove Track">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                `;
                row.addEventListener('dblclick', () => playTrackById(track.id));
                tracksContainer.appendChild(row);
            }
        });
    }

    function setActiveView(type, value) {
        currentView = { type, value };
        document.querySelectorAll('.box15').forEach(btn => {
            btn.classList.toggle('active', type === 'nav' && btn.dataset.nav === value);
        });

        if (type === 'nav') {
            if (value === 'all') {
                viewBadge.textContent = 'STUDIO COLLECTION';
                viewTitle.textContent = 'All Tracks';
                viewSubtitle.textContent = 'Curated working tracks, persistent local storage, real-time EQ tuning, and dual layout views.';
                heroCover.src = coverArtPool[0];
            } else if (value === 'favorites') {
                viewBadge.textContent = 'SAVED CATALOG';
                viewTitle.textContent = 'Liked Songs';
                viewSubtitle.textContent = 'Bookmarked tracks saved in your browser storage for instant access.';
                heroCover.src = coverArtPool[1];
            } else if (value === 'recent') {
                viewBadge.textContent = 'LATEST QUEUE';
                viewTitle.textContent = 'Recently Added';
                viewSubtitle.textContent = 'Newest audio files and synthesizer sequences added to your session.';
                heroCover.src = coverArtPool[2];
            }
        } else if (type === 'playlist') {
            const pl = playlists.find(p => p.id === value);
            if (pl) {
                viewBadge.textContent = 'CUSTOM PLAYLIST';
                viewTitle.textContent = pl.name;
                viewSubtitle.textContent = pl.description || 'Custom user curated audio playlist.';
                heroCover.src = coverArtPool[3];
            }
        }

        renderPlaylists();
        renderTracks();
    }

    function playTrackById(id) {
        const track = tracks.find(t => t.id === id);
        if (!track) return;

        initAudioGraph();
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        currentTrackId = track.id;
        audioEngine.src = track.url;
        audioEngine.playbackRate = speedSteps[currentSpeedIndex];
        audioEngine.play().then(() => {
            isPlaying = true;
            updatePlayerUI(track);
            renderTracks();
        }).catch(() => {
            showToast('Unable to play audio file');
        });
    }

    function updatePlayerUI(track) {
        if (!track) return;
        playerCover.src = track.cover;
        playerTitle.textContent = track.title;
        playerArtist.textContent = track.artist;
        playPauseBtn.innerHTML = isPlaying ? '<i class="fa-solid fa-pause"></i>' : '<i class="fa-solid fa-play"></i>';
        playerLikeBtn.classList.toggle('liked', track.liked);
        playerLikeBtn.innerHTML = track.liked ? '<i class="fa-solid fa-bookmark"></i>' : '<i class="fa-regular fa-bookmark"></i>';
    }

    function togglePlayPause() {
        if (!currentTrackId) {
            const list = getFilteredTracks();
            if (list.length > 0) {
                playTrackById(list[0].id);
            } else {
                showToast('Upload or select a track first');
            }
            return;
        }

        if (isPlaying) {
            audioEngine.pause();
            isPlaying = false;
        } else {
            initAudioGraph();
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            audioEngine.playbackRate = speedSteps[currentSpeedIndex];
            audioEngine.play();
            isPlaying = true;
        }

        const currentTrack = tracks.find(t => t.id === currentTrackId);
        updatePlayerUI(currentTrack);
        renderTracks();
    }

    function playNextTrack() {
        const list = getFilteredTracks();
        if (list.length === 0) return;

        if (isShuffle) {
            const randomTrack = list[Math.floor(Math.random() * list.length)];
            playTrackById(randomTrack.id);
            return;
        }

        const idx = list.findIndex(t => t.id === currentTrackId);
        const nextIdx = (idx + 1) % list.length;
        playTrackById(list[nextIdx].id);
    }

    function playPrevTrack() {
        const list = getFilteredTracks();
        if (list.length === 0) return;

        const idx = list.findIndex(t => t.id === currentTrackId);
        const prevIdx = (idx - 1 + list.length) % list.length;
        playTrackById(list[prevIdx].id);
    }

    function handleFilesUpload(files) {
        const audioFiles = Array.from(files).filter(file => file.type.startsWith('audio/'));
        if (audioFiles.length === 0) {
            showToast('Please select valid audio files (MP3, WAV, OGG)');
            return;
        }

        const targetPlaylistId = currentView.type === 'playlist' ? currentView.value : null;

        audioFiles.forEach((file, index) => {
            const objectUrl = URL.createObjectURL(file);
            const cleanName = file.name.replace(/\.[^/.]+$/, '');
            const parts = cleanName.split('-');
            const artist = parts.length > 1 ? parts[0].trim() : 'Local Upload';
            const title = parts.length > 1 ? parts.slice(1).join('-').trim() : cleanName;

            const newTrack = {
                id: 'trk-' + Date.now() + '-' + index,
                title: title,
                artist: artist,
                url: objectUrl,
                duration: 0,
                liked: false,
                playlistId: targetPlaylistId,
                cover: coverArtPool[(tracks.length + index) % coverArtPool.length],
                addedAt: Date.now() + index,
                synthParams: null,
                isLocalFile: true
            };

            const tempAudio = new Audio(objectUrl);
            tempAudio.addEventListener('loadedmetadata', () => {
                newTrack.duration = tempAudio.duration;
                renderTracks();
            });

            tracks.unshift(newTrack);
        });

        renderPlaylists();
        renderTracks();
        showToast(`Uploaded ${audioFiles.length} audio file${audioFiles.length > 1 ? 's' : ''}`);
    }

    function toggleTrackLike(id) {
        const track = tracks.find(t => t.id === id);
        if (!track) return;
        track.liked = !track.liked;
        if (track.id === currentTrackId) {
            updatePlayerUI(track);
        }
        saveStateToStorage();
        renderTracks();
        showToast(track.liked ? 'Saved to Liked Songs' : 'Removed from Liked Songs');
    }

    function deleteTrack(id) {
        tracks = tracks.filter(t => t.id !== id);
        if (currentTrackId === id) {
            audioEngine.pause();
            isPlaying = false;
            currentTrackId = null;
            playerTitle.textContent = 'No Track Selected';
            playerArtist.textContent = 'Select or upload a track';
            playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        }
        saveStateToStorage();
        renderPlaylists();
        renderTracks();
        showToast('Track deleted from library');
    }

    function deletePlaylist(id) {
        playlists = playlists.filter(p => p.id !== id);
        tracks.forEach(t => {
            if (t.playlistId === id) t.playlistId = null;
        });
        saveStateToStorage();
        if (currentView.type === 'playlist' && currentView.value === id) {
            setActiveView('nav', 'all');
        } else {
            renderPlaylists();
            renderTracks();
        }
        showToast('Playlist removed');
    }

    function openAssignModal(trackId) {
        trackToAssignId = trackId;
        assignPlaylistOptions.innerHTML = '';

        const unassignBtn = document.createElement('button');
        unassignBtn.className = 'assign-option-btn';
        unassignBtn.innerHTML = '<span>No Playlist (Library Only)</span><i class="fa-solid fa-ban"></i>';
        unassignBtn.addEventListener('click', () => {
            assignTrackToPlaylist(null);
        });
        assignPlaylistOptions.appendChild(unassignBtn);

        playlists.forEach(pl => {
            const btn = document.createElement('button');
            btn.className = 'assign-option-btn';
            btn.innerHTML = `<span>${pl.name}</span><i class="fa-solid fa-plus"></i>`;
            btn.addEventListener('click', () => {
                assignTrackToPlaylist(pl.id);
            });
            assignPlaylistOptions.appendChild(btn);
        });

        assignModal.classList.add('open');
    }

    function assignTrackToPlaylist(playlistId) {
        const track = tracks.find(t => t.id === trackToAssignId);
        if (track) {
            track.playlistId = playlistId;
            saveStateToStorage();
            renderPlaylists();
            renderTracks();
            showToast('Playlist updated');
        }
        assignModal.classList.remove('open');
    }

    document.querySelectorAll('.box15').forEach(btn => {
        btn.addEventListener('click', () => {
            setActiveView('nav', btn.dataset.nav);
        });
    });

    listViewBtn.addEventListener('click', () => setViewMode('list'));
    gridViewBtn.addEventListener('click', () => setViewMode('grid'));

    resetStorageBtn.addEventListener('click', () => {
        localStorage.removeItem(STORAGE_KEY_PLAYLISTS);
        localStorage.removeItem(STORAGE_KEY_TRACKS);
        localStorage.removeItem(STORAGE_KEY_SETTINGS);
        audioEngine.pause();
        isPlaying = false;
        currentTrackId = null;
        playlists = JSON.parse(JSON.stringify(defaultPlaylists));
        tracks = createDefaultTracks();
        saveStateToStorage();
        setActiveView('nav', 'all');
        showToast('Library restored to default studio catalog');
    });

    tracksContainer.addEventListener('click', (e) => {
        const playBtn = e.target.closest('[data-play]');
        const likeBtn = e.target.closest('[data-like]');
        const assignBtn = e.target.closest('[data-assign]');
        const delBtn = e.target.closest('[data-delete]');

        if (playBtn) playTrackById(playBtn.dataset.play);
        if (likeBtn) toggleTrackLike(likeBtn.dataset.like);
        if (assignBtn) openAssignModal(assignBtn.dataset.assign);
        if (delBtn) deleteTrack(delBtn.dataset.delete);
    });

    playPauseBtn.addEventListener('click', togglePlayPause);
    nextBtn.addEventListener('click', playNextTrack);
    prevBtn.addEventListener('click', playPrevTrack);

    shuffleBtn.addEventListener('click', () => {
        isShuffle = !isShuffle;
        shuffleBtn.classList.toggle('active', isShuffle);
        showToast(isShuffle ? 'Shuffle enabled' : 'Shuffle disabled');
    });

    repeatBtn.addEventListener('click', () => {
        isRepeat = !isRepeat;
        repeatBtn.classList.toggle('active', isRepeat);
        showToast(isRepeat ? 'Repeat enabled' : 'Repeat disabled');
    });

    playerLikeBtn.addEventListener('click', () => {
        if (currentTrackId) toggleTrackLike(currentTrackId);
    });

    speedBtn.addEventListener('click', () => {
        currentSpeedIndex = (currentSpeedIndex + 1) % speedSteps.length;
        const rate = speedSteps[currentSpeedIndex];
        audioEngine.playbackRate = rate;
        speedBtn.textContent = `${rate.toFixed(rate % 1 === 0 ? 1 : 2)}x`;
        showToast(`Playback speed: ${speedBtn.textContent}`);
    });

    eqToggleBtn.addEventListener('click', () => {
        eqDrawer.classList.toggle('open');
        eqToggleBtn.classList.toggle('active', eqDrawer.classList.contains('open'));
    });

    bassSlider.addEventListener('input', () => {
        const val = Number(bassSlider.value);
        bassVal.textContent = `${val} dB`;
        if (bassFilter) bassFilter.gain.value = val;
        saveStateToStorage();
    });

    midSlider.addEventListener('input', () => {
        const val = Number(midSlider.value);
        midVal.textContent = `${val} dB`;
        if (midFilter) midFilter.gain.value = val;
        saveStateToStorage();
    });

    trebleSlider.addEventListener('input', () => {
        const val = Number(trebleSlider.value);
        trebleVal.textContent = `${val} dB`;
        if (trebleFilter) trebleFilter.gain.value = val;
        saveStateToStorage();
    });

    resetEqBtn.addEventListener('click', () => {
        bassSlider.value = 0;
        midSlider.value = 0;
        trebleSlider.value = 0;
        bassVal.textContent = '0 dB';
        midVal.textContent = '0 dB';
        trebleVal.textContent = '0 dB';
        if (bassFilter) bassFilter.gain.value = 0;
        if (midFilter) midFilter.gain.value = 0;
        if (trebleFilter) trebleFilter.gain.value = 0;
        saveStateToStorage();
        showToast('Equalizer reset to flat');
    });

    audioEngine.addEventListener('timeupdate', () => {
        if (!audioEngine.duration) return;
        const pct = (audioEngine.currentTime / audioEngine.duration) * 100;
        progressBar.value = pct;
        currentTimeEl.textContent = formatTime(audioEngine.currentTime);
        durationEl.textContent = formatTime(audioEngine.duration);
    });

    audioEngine.addEventListener('ended', () => {
        if (isRepeat) {
            audioEngine.currentTime = 0;
            audioEngine.play();
        } else {
            playNextTrack();
        }
    });

    progressBar.addEventListener('input', () => {
        if (!audioEngine.duration) return;
        audioEngine.currentTime = (progressBar.value / 100) * audioEngine.duration;
    });

    volumeBar.addEventListener('input', () => {
        audioEngine.volume = volumeBar.value / 100;
        muteBtn.innerHTML = audioEngine.volume === 0
            ? '<i class="fa-solid fa-volume-xmark"></i>'
            : '<i class="fa-solid fa-volume-high"></i>';
    });

    muteBtn.addEventListener('click', () => {
        audioEngine.muted = !audioEngine.muted;
        muteBtn.innerHTML = audioEngine.muted
            ? '<i class="fa-solid fa-volume-xmark"></i>'
            : '<i class="fa-solid fa-volume-high"></i>';
    });

    audioUploadInput.addEventListener('change', (e) => {
        handleFilesUpload(e.target.files);
        audioUploadInput.value = '';
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        handleFilesUpload(e.dataTransfer.files);
    });

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderTracks();
    });

    themeToggleBtn.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        themeToggleBtn.innerHTML = isLight
            ? '<i class="fa-solid fa-sun"></i>'
            : '<i class="fa-solid fa-circle-half-stroke"></i>';
        saveStateToStorage();
    });

    createDemoTrackBtn.addEventListener('click', () => {
        const originalHTML = createDemoTrackBtn.innerHTML;
        createDemoTrackBtn.disabled = true;
        createDemoTrackBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Loading...</span>';

        setTimeout(() => {
            const freqs = [174.61, 196.0, 220.0, 246.94, 261.63, 293.66];
            const names = ['Pulse Carrier', 'Harmonic Bus', 'Low End Cut', 'Tape Loop', 'Vector Chord', 'Phase Shift'];
            const randFreq = freqs[Math.floor(Math.random() * freqs.length)];
            const randTempo = Number((2.5 + Math.random() * 1.8).toFixed(2));
            const randPattern = Math.floor(Math.random() * 3);
            const randName = names[Math.floor(Math.random() * names.length)] + ' #' + (tracks.length + 1);

            const newDemo = {
                id: 'trk-synth-' + Date.now(),
                title: randName,
                artist: 'WebAudio Synthesizer',
                url: generateSynthWavUrl(randFreq, randTempo, randPattern),
                duration: 14,
                liked: false,
                playlistId: currentView.type === 'playlist' ? currentView.value : 'pl-1',
                cover: coverArtPool[tracks.length % coverArtPool.length],
                addedAt: Date.now(),
                synthParams: { freq: randFreq, tempo: randTempo, pattern: randPattern },
                isLocalFile: false
            };

            tracks.unshift(newDemo);
            saveStateToStorage();
            renderPlaylists();
            renderTracks();
            createDemoTrackBtn.innerHTML = originalHTML;
            createDemoTrackBtn.disabled = false;
            showToast('Generated and saved new synth track');
        }, 2000);
    });

    playAllBtn.addEventListener('click', () => {
        const list = getFilteredTracks();
        if (list.length > 0) {
            playTrackById(list[0].id);
        }
    });

    shuffleAllBtn.addEventListener('click', () => {
        const list = getFilteredTracks();
        if (list.length > 0) {
            isShuffle = true;
            shuffleBtn.classList.add('active');
            const randomTrack = list[Math.floor(Math.random() * list.length)];
            playTrackById(randomTrack.id);
        }
    });

    openPlaylistModalBtn.addEventListener('click', () => {
        playlistModal.classList.add('open');
    });

    closePlaylistModalBtn.addEventListener('click', () => {
        playlistModal.classList.remove('open');
    });

    closeAssignModalBtn.addEventListener('click', () => {
        assignModal.classList.remove('open');
    });

    playlistForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('playlistNameInput');
        const descInput = document.getElementById('playlistDescInput');
        const name = nameInput.value.trim();
        if (!name) return;

        const originalText = savePlaylistBtn.textContent;
        savePlaylistBtn.disabled = true;
        savePlaylistBtn.textContent = 'Loading...';

        setTimeout(() => {
            const newPl = {
                id: 'pl-' + Date.now(),
                name: name,
                description: descInput.value.trim()
            };
            playlists.push(newPl);
            nameInput.value = '';
            descInput.value = '';
            savePlaylistBtn.textContent = originalText;
            savePlaylistBtn.disabled = false;
            playlistModal.classList.remove('open');
            saveStateToStorage();
            setActiveView('playlist', newPl.id);
            showToast(`Playlist "${newPl.name}" created and saved`);
        }, 2000);
    });

    loadStateFromStorage();
    renderPlaylists();
    renderTracks();
});