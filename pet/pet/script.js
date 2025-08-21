document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const petContainer = document.getElementById('pet-container');
    const petImage = document.getElementById('pet-image');
    const petNameEl = document.getElementById('pet-name');
    const levelBar = document.getElementById('level-bar');
    const levelText = document.getElementById('level-text');
    const xpBar = document.getElementById('xp-bar');
    const xpText = document.getElementById('xp-text');
    const hungerBar = document.getElementById('hunger-bar');
    const hungerText = document.getElementById('hunger-text');
    const happinessBar = document.getElementById('happiness-bar');
    const happinessText = document.getElementById('happiness-text');
    const energyBar = document.getElementById('energy-bar');
    const energyText = document.getElementById('energy-text');
    const hygieneBar = document.getElementById('hygiene-bar');
    const hygieneText = document.getElementById('hygiene-text');
    const feedBtn = document.getElementById('feed-btn');
    const playBtn = document.getElementById('play-btn');
    const cleanBtn = document.getElementById('clean-btn');
    const sleepBtn = document.getElementById('sleep-btn');
    const messageBox = document.getElementById('message-box');
    const messageText = document.getElementById('message-text');
    const closeMessageBtn = document.getElementById('close-message-btn');
    const gameSelectionModal = document.getElementById('game-selection-modal');
    const forcaBtn = document.getElementById('forca-btn');
    const coresBtn = document.getElementById('cores-btn');
    const closeSelectionBtn = document.getElementById('close-selection-btn');

    // Verificar elementos DOM
    const requiredElements = {
        petContainer, petImage, petNameEl,
        levelBar, xpBar, hungerBar, happinessBar, energyBar, hygieneBar,
        gameSelectionModal, forcaBtn, coresBtn, closeSelectionBtn
    };
    for (const [key, value] of Object.entries(requiredElements)) {
        if (!value) {
            console.error(`Erro: Elemento #${key} não encontrado no DOM!`);
            return;
        }
    }

    // --- Pet State Variables ---
    localStorage.removeItem('petState');
    let pet = {
        name: 'Nicky',
        level: 1,
        xp: 0,
        xpToNextLevel: 100,
        hunger: 100,
        happiness: 100,
        energy: 100,
        hygiene: 100
    };
    console.log('Estado inicial do pet (após reset):', pet);
    localStorage.setItem('petState', JSON.stringify(pet));

    const decayRates = {
        hunger: 1.0,
        happiness: 1.0,
        energy: 1.0,
        hygiene: 1.0
    };

    const actionEffects = {
        feed: { hunger: 30, happiness: 10, energy: -5, hygiene: -5, xp: 10 },
        play: { hunger: -10, happiness: 30, energy: -20, hygiene: -10, xp: 20 },
        clean: { hunger: -5, happiness: 10, energy: -5, hygiene: 40, xp: 5 },
        sleep: { hunger: -10, happiness: 10, energy: 50, hygiene: -5, xp: 5 }
    };

    const petImages = {
        1: "https://www.patasdacasa.com.br/sites/default/files/styles/article_detail_1200/public/2024-10/GettyImages-1443769180.jpg.webp?itok=_zMGgEct",
        2: "https://www.patasdacasa.com.br/sites/default/files/styles/article_detail_1200/public/2024-10/GettyImages-1443769180.jpg.webp?itok=_zMGgEct",
        3: "https://www.patasdacasa.com.br/sites/default/files/styles/article_detail_1200/public/2024-10/GettyImages-1443769180.jpg.webp?itok=_zMGgEct",
        4: "https://www.patasdacasa.com.br/sites/default/files/styles/article_detail_1200/public/2024-10/GettyImages-1443769180.jpg.webp?itok=_zMGgEct"
    };

    let gameInterval = null;
    let isMinigameActive = false;

    // --- Helper Functions ---
    function savePetState() {
        console.log('Salvando estado do pet:', pet);
        localStorage.setItem('petState', JSON.stringify(pet));
    }

    function showMessage(message) {
        messageText.textContent = message;
        messageBox.style.display = 'flex';
    }

    function hideMessage() {
        messageBox.style.display = 'none';
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(value, max));
    }

    function getStatusColor(percentage) {
        if (percentage > 70) return '#4caf50';
        if (percentage > 30) return '#ffeb3b';
        return '#f44336';
    }

    function updateUI() {
        levelBar.style.width = `${pet.level * 25}%`;
        levelText.textContent = `Nível ${pet.level}`;
        xpBar.style.width = `${(pet.xp / pet.xpToNextLevel) * 100}%`;
        xpText.textContent = `${Math.round(pet.xp)}/${pet.xpToNextLevel}`;
        hungerBar.style.width = `${pet.hunger}%`;
        hungerText.textContent = `${Math.round(pet.hunger * 100) / 100}%`;
        hungerBar.style.backgroundColor = getStatusColor(pet.hunger);
        happinessBar.style.width = `${pet.happiness}%`;
        happinessText.textContent = `${Math.round(pet.happiness * 100) / 100}%`;
        happinessBar.style.backgroundColor = getStatusColor(pet.happiness);
        energyBar.style.width = `${pet.energy}%`;
        energyText.textContent = `${Math.round(pet.energy * 100) / 100}%`;
        energyBar.style.backgroundColor = getStatusColor(pet.energy);
        hygieneBar.style.width = `${pet.hygiene}%`;
        hygieneText.textContent = `${Math.round(pet.hygiene * 100) / 100}%`;
        hygieneBar.style.backgroundColor = getStatusColor(pet.hygiene);
        petImage.src = petImages[pet.level] || petImages[1];
        playBtn.disabled = pet.energy < 20 || isMinigameActive;
        feedBtn.disabled = pet.hunger > 90 || isMinigameActive;
        sleepBtn.disabled = pet.energy > 80 || isMinigameActive;
        cleanBtn.disabled = pet.hygiene > 90 || isMinigameActive;
        console.log('UI atualizada, Status:', {
            hunger: pet.hunger,
            happiness: pet.happiness,
            energy: pet.energy,
            hygiene: pet.hygiene
        });
    }

    function applyActionEffects(effects) {
        for (const stat in effects) {
            if (pet.hasOwnProperty(stat)) {
                pet[stat] = clamp(pet[stat] + effects[stat], 0, stat === 'xp' ? Infinity : 100);
            }
        }
        checkLevelUp();
        savePetState();
        updateUI();
    }

    function checkLevelUp() {
        if (pet.xp >= pet.xpToNextLevel && pet.level < 4) {
            pet.level++;
            pet.xp = 0;
            pet.xpToNextLevel *= 1.5;
            showMessage(`${pet.name} subiu para o nível ${pet.level}!`);
            petImage.src = petImages[pet.level];
            savePetState();
        }
    }

    function timeProgression() {
        pet.hunger = clamp(pet.hunger - decayRates.hunger, 0, 100);
        pet.happiness = clamp(pet.happiness - decayRates.happiness, 0, 100);
        pet.energy = clamp(pet.energy - decayRates.energy, 0, 100);
        pet.hygiene = clamp(pet.hygiene - decayRates.hygiene, 0, 100);
        savePetState();
        updateUI();
        checkPetStatus();
    }

    function checkPetStatus() {
        if (pet.hunger <= 0) {
            showMessage(`${pet.name} está faminto! Alimente-o logo!`);
            pet.happiness = clamp(pet.happiness - 0.5, 0, 100);
        }
        if (pet.happiness <= 0) {
            showMessage(`${pet.name} está muito triste! Brinque com ele!`);
            pet.energy = clamp(pet.energy - 0.5, 0, 100);
        }
        if (pet.energy <= 0) {
            showMessage(`${pet.name} está exausto! Ele precisa dormir!`);
            pet.happiness = clamp(pet.happiness - 0.5, 0, 100);
        }
        if (pet.hygiene <= 0) {
            showMessage(`${pet.name} está sujo! Dê um banho nele!`);
            pet.happiness = clamp(pet.happiness - 0.5, 0, 100);
        }
        savePetState();
    }

    // --- Event Listeners ---
    feedBtn.addEventListener('click', () => {
        applyActionEffects(actionEffects.feed);
        showMessage(`${pet.name} comeu! A fome diminuiu.`);
    });

    playBtn.addEventListener('click', () => {
        if (pet.energy < 20) {
            showMessage(`${pet.name} está muito cansado para brincar. Ele precisa de energia!`);
            return;
        }
        isMinigameActive = true;
        updateUI();
        gameSelectionModal.style.display = 'flex';
    });

    cleanBtn.addEventListener('click', () => {
        applyActionEffects(actionEffects.clean);
        showMessage(`${pet.name} está limpinho!`);
    });

    sleepBtn.addEventListener('click', () => {
        applyActionEffects(actionEffects.sleep);
        showMessage(`${pet.name} tirou um cochilo e recuperou as energias!`);
    });

    closeMessageBtn.addEventListener('click', hideMessage);

    forcaBtn.addEventListener('click', () => {
        applyActionEffects(actionEffects.play);
        showMessage(`${pet.name} está brincando! A felicidade aumentou.`);
        savePetState();
        window.location.href = 'forca.html';
    });

    coresBtn.addEventListener('click', () => {
        applyActionEffects(actionEffects.play);
        showMessage(`${pet.name} está brincando! A felicidade aumentou.`);
        savePetState();
        window.location.href = 'cores.html';
    });

    closeSelectionBtn.addEventListener('click', () => {
        gameSelectionModal.style.display = 'none';
        isMinigameActive = false;
        updateUI();
    });

    // Initial setup
    petNameEl.textContent = pet.name;
    updateUI();
    setTimeout(() => {
        gameInterval = setInterval(timeProgression, 1000);
        console.log('Time progression iniciado após 10 segundos');
    }, 10000);
});