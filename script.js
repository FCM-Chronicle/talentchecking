// --- 데이터 초기화 및 설정 ---
const USERS = ['하준', '윤하', '준성', '엄마', '아빠'];
const SEAT_TIME_MS = 2 * 60 * 60 * 1000; // 2시간

let data = {
    users: {},
    products: [],
    seats: { A: null, B: null, C: null, D: null, E: null },
    customCurrencies: [], // { id, name, desc, useMileage }
    duties: [], // { id, name, reward: { amount, currency, currencyName } }
    lastLoginDate: ''
};

// --- 로컬 스토리지 관리 ---
function loadData() {
    const stored = localStorage.getItem('dalantSystem');
    if (stored) {
        data = JSON.parse(stored);
        // --- Data migration for new features ---
        data.definedEffects = data.definedEffects || [];
        data.customCurrencies = data.customCurrencies || [];
        data.duties = data.duties || [];
        USERS.forEach(name => {
            if (data.users[name]) {
                // If effects are old string-based, reset for new ID-based system
                if (data.users[name].effects && data.users[name].effects.length > 0 && typeof data.users[name].effects[0] === 'string') {
                    data.users[name].effects = [];
                }
                 // ensure effects array exists
                data.users[name].effects = data.users[name].effects || [];
                data.users[name].customBalances = data.users[name].customBalances || {};
                data.users[name].duties = data.users[name].duties || [];
            }
        });
    } else {
        // 초기 데이터 생성
        USERS.forEach(name => {
            data.users[name] = {
                dalant: 0,
                mileage: 0,
                history: [],
                effects: [], // Now stores effect IDs
                customBalances: {},
                duties: []
            };
        });
        // 기본 식권 상품 추가
        data.products.push({ id: Date.now(), name: '식권', price: 3, type: 'dalant', rate: 0 });
        data.definedEffects = []; // Initialize defined effects
        data.customCurrencies = [];
        data.duties = [];
        saveData();
    }
}

function saveData() {
    localStorage.setItem('dalantSystem', JSON.stringify(data));
    renderAll();
}

// --- 기능 6: 하준 급여 지급 ---
function checkSalary() {
    const today = new Date().toDateString();
    if (data.lastLoginDate !== today) {
        // 날짜가 바뀌었으면 하준에게 급여 지급
        if (data.users['하준']) {
            data.users['하준'].dalant += 8;
            data.users['하준'].history.unshift({
                date: new Date().toLocaleString(),
                desc: '일일 급여 + 개발비',
                amount: +8,
                type: 'dalant'
            });
            const msgEl = document.getElementById('salary-msg');
            // if(msgEl) msgEl.innerText = `🎉 새로운 날이 밝았습니다! 개발자 하준에게 8달란트가 지급되었습니다.`; // 메시지 표시 제거
        }
        data.lastLoginDate = today;
        saveData();
    }
}

// --- 렌더링 함수들 ---
function renderAll() {
    renderUsers();
    renderSelects();
    renderProducts();
    renderSeats();
    renderDefinedEffects();
    renderCurrencies();
    renderDefinedDuties();
}

function renderUsers() {
    const list = document.getElementById('user-list');
    if (!list) return;
    list.innerHTML = '';
    
    USERS.forEach(name => {
        const user = data.users[name];
        const div = document.createElement('div');
        div.className = 'card user-card';
        
        let effectsHtml = '';
        if (user.effects && user.effects.length > 0) {
            const effectNames = user.effects.map(effectId => {
                const effect = data.definedEffects.find(e => e.id === effectId);
                return effect ? `${effect.name} <button class="effect-remove-btn" onclick="removeEffect('${name}', ${effectId})">x</button>` : '알 수 없는 효과';
            }).join(' ');
            effectsHtml = `<div class="effect-tag">✨ ${effectNames}</div>`;
        }

        // 의무 목록 표시
        let dutiesHtml = '';
        if (user.duties && user.duties.length > 0) {
            dutiesHtml += '<h5>해야 할 일:</h5><ul class="duty-list">';
            user.duties.forEach((dutyId, index) => {
                const duty = data.duties.find(d => d.id === dutyId);
                if (duty) {
                    const rewardText = duty.reward && duty.reward.amount > 0 ? `(보상: ${duty.reward.amount} ${duty.reward.currencyName})` : '(보상 없음)';
                    dutiesHtml += `
                        <li>
                            <span>${duty.name} ${rewardText}</span>
                            <div>
                                <button class="btn-primary" style="font-size:0.7em; padding: 2px 5px;" onclick="completeDuty('${name}', ${index})">완료</button>
                                <button class="btn-danger" style="font-size:0.7em; padding: 2px 5px;" onclick="removeDuty('${name}', ${index})">X</button>
                            </div>
                        </li>
                    `;
                }
            });
            dutiesHtml += '</ul>';
        }

        // 커스텀 재화 표시
        let customCurrencyHtml = '';
        data.customCurrencies.forEach(curr => {
            const amount = user.customBalances[curr.id] || 0;
            if (amount > 0) {
                customCurrencyHtml += `<div style="font-size:0.9em; color:#555;">${curr.name}: <b>${amount}</b></div>`;
            }
        });

        div.innerHTML = `
            <div>
                <h3>${name}</h3>
                ${effectsHtml}
            </div>
            <div style="text-align:right;">
                <div class="balance">${user.dalant} 달란트</div>
                <div class="mileage">M ${user.mileage}</div>
                ${customCurrencyHtml}
                ${dutiesHtml}
                <button class="btn-secondary" style="margin-top:5px; font-size:0.8em;" onclick="showHistory('${name}')">내역보기</button>
            </div>
        `;
        list.appendChild(div);
    });
}

function renderSelects() {
    const buyerSel = document.getElementById('buyer-select');
    const adminSel = document.getElementById('admin-user-select');
    const effectUserSel = document.getElementById('effect-user-select');
    const effectProdTargetSel = document.getElementById('new-effect-product-target');
    const newProdTypeSel = document.getElementById('new-prod-type');
    const adminCurrencySel = document.getElementById('admin-currency-select');
    const dutyUserSel = document.getElementById('duty-user-select');
    const newDutyRewardCurrencySel = document.getElementById('new-duty-reward-currency');
    
    if (!buyerSel) return;

    buyerSel.innerHTML = '';
    effectUserSel.innerHTML = '';
    dutyUserSel.innerHTML = '<option value="all">모두에게</option>';
    adminSel.innerHTML = '<option value="all">모두에게</option>';
    effectProdTargetSel.innerHTML = '';
    
    // 상품 등록 시 결제 수단 선택 초기화 (기본값 유지)
    newProdTypeSel.innerHTML = `
        <option value="dalant">달란트 결제</option>
        <option value="mileage">마일리지 결제</option>
    `;
    
    // 관리자 지급 재화 선택 초기화
    adminCurrencySel.innerHTML = `
        <option value="dalant">달란트</option>
        <option value="mileage">마일리지</option>
    `;
    newDutyRewardCurrencySel.innerHTML = `
        <option value="dalant">달란트</option>
        <option value="mileage">마일리지</option>
    `;

    USERS.forEach(name => {
        buyerSel.add(new Option(name, name));
        adminSel.add(new Option(name, name));
        effectUserSel.add(new Option(name, name));
        dutyUserSel.add(new Option(name, name));
    });

    data.products.forEach(prod => {
        effectProdTargetSel.add(new Option(prod.name, prod.name));
    });

    // 커스텀 재화 옵션 추가
    data.customCurrencies.forEach(curr => {
        newProdTypeSel.add(new Option(`${curr.name} 결제`, curr.id));
        adminCurrencySel.add(new Option(curr.name, curr.id));
        newDutyRewardCurrencySel.add(new Option(curr.name, curr.id));
    });
}

function renderProducts() {
    const list = document.getElementById('product-list');
    if (!list) return;
    list.innerHTML = '';
    
    data.products.forEach((prod, index) => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.display = 'flex';
        div.style.justifyContent = 'space-between';
        div.style.alignItems = 'center';
        
        let priceUnit = '';
        if (prod.type === 'dalant') priceUnit = '달란트';
        else if (prod.type === 'mileage') priceUnit = '마일리지';
        else {
            const curr = data.customCurrencies.find(c => c.id == prod.type);
            priceUnit = curr ? curr.name : '알수없음';
        }

        const priceText = `${prod.price} ${priceUnit}`;
        const bonusText = prod.rate > 0 ? `(적립 ${prod.rate}%)` : '';

        div.innerHTML = `
            <span><b>${prod.name}</b> - ${priceText} ${bonusText}</span>
            <div>
                <button class="btn-primary" onclick="buyProduct(${index})">구매</button>
                <button class="btn-danger" style="font-size:0.7em" onclick="deleteProduct(${index})">삭제</button>
            </div>
        `;
        list.appendChild(div);
    });
}

// --- 기능 4: 좌석 및 타이머 ---
function renderSeats() {
    const now = Date.now();
    ['A', 'B', 'C', 'D', 'E'].forEach(seatId => {
        const seatEl = document.getElementById(`seat-${seatId}`);
        if (!seatEl) return;
        
        const seatData = data.seats[seatId];
        const timerEl = seatEl.querySelector('.seat-timer');

        if (seatData && seatData.occupied) {
            const remaining = seatData.expireTime - now;
            if (remaining > 0) {
                seatEl.classList.add('occupied');
                const mins = Math.ceil(remaining / 60000);
                timerEl.innerText = `${seatData.user} (${mins}분)`;
            } else {
                // 시간 만료 시 자동 해제
                data.seats[seatId] = null;
                seatEl.classList.remove('occupied');
                timerEl.innerText = '';
                saveData(); // 상태 변경 저장
            }
        } else {
            seatEl.classList.remove('occupied');
            timerEl.innerText = '';
        }
    });
}

// 1분마다 좌석 체크 (화면 갱신)
setInterval(renderSeats, 60000); 

function reserveSeat(seatId) {
    const seatData = data.seats[seatId];
    const now = Date.now();

    if (seatData && seatData.occupied && seatData.expireTime > now) {
        alert('이미 사용 중인 좌석입니다.');
        return;
    }

    const buyerSel = document.getElementById('buyer-select');
    const user = buyerSel ? buyerSel.value : '';
    
    if (!confirm(`${user}님이 ${seatId} 좌석을 2시간 동안 사용하시겠습니까?`)) return;

    data.seats[seatId] = {
        occupied: true,
        user: user,
        startTime: now,
        expireTime: now + SEAT_TIME_MS
    };
    saveData();
    alert('좌석이 예약되었습니다.');
}

// --- 기능 2 & 3: 상품 구매 및 통장 ---
function buyProduct(index) {
    const prod = data.products[index];
    const buyerSel = document.getElementById('buyer-select');
    const buyerName = buyerSel.value;
    const user = data.users[buyerName];
    
    // --- 효과 적용 (할인/무료) 계산 ---
    let finalPrice = prod.price;
    const userEffects = user.effects.map(effectId => 
        data.definedEffects.find(eff => eff.id === effectId)
    ).filter(Boolean);

    userEffects.forEach(effect => {
        if (effect.targetProductName === prod.name) {
            if (effect.type === 'discount_amount') {
                finalPrice -= effect.amount;
            } else if (effect.type === 'discount_rate') {
                finalPrice -= Math.floor(finalPrice * (effect.amount / 100));
            } else if (effect.type === 'free_pass') {
                finalPrice = 0;
            }
        }
    });
    if (finalPrice < 0) finalPrice = 0;

    // --- 결제 로직 ---
    let currencyName = '';
    let isMileageEligible = false;

    if (prod.type === 'dalant') {
        currencyName = '달란트';
        isMileageEligible = true;
        if (user.dalant < finalPrice) {
            alert('달란트가 부족합니다!');
            return;
        }
        user.dalant -= finalPrice;
    } else if (prod.type === 'mileage') {
        currencyName = '마일리지';
        if (user.mileage < finalPrice) {
            alert('마일리지가 부족합니다!');
            return;
        }
        user.mileage -= finalPrice;
    } else {
        // 커스텀 재화
        const curr = data.customCurrencies.find(c => c.id == prod.type);
        if (!curr) { alert('존재하지 않는 재화입니다.'); return; }
        currencyName = curr.name;
        isMileageEligible = curr.useMileage;
        
        const currentBalance = user.customBalances[curr.id] || 0;
        if (currentBalance < finalPrice) {
            alert(`${curr.name}이(가) 부족합니다!`);
            return;
        }
        user.customBalances[curr.id] = currentBalance - finalPrice;
    }

    // 마일리지 적립 (할인된 최종 가격 기준)
    if (isMileageEligible && prod.rate > 0 && finalPrice > 0) {
        const bonus = Math.floor(finalPrice * (prod.rate / 100));
        user.mileage += bonus;
        if (bonus > 0) {
            user.history.unshift({
                date: new Date().toLocaleString(),
                desc: `마일리지 적립 (${prod.name})`,
                amount: `+${bonus}`,
                type: 'mileage'
            });
        }
    }

    // 기록
    user.history.unshift({
        date: new Date().toLocaleString(),
        desc: `구매: ${prod.name}`,
        amount: -finalPrice,
        type: prod.type === 'dalant' ? 'dalant' : (prod.type === 'mileage' ? 'mileage' : currencyName)
    });

    alert(`${prod.name} 구매 완료! (지불: ${finalPrice} ${currencyName})`);

    // --- 효과 적용 로직 (환급형) ---
    // 할인/무료는 위에서 이미 적용됨. 여기서는 구매 후 발동하는 '환급'만 처리

    userEffects.forEach(effect => {
        if (effect.type === 'product_rebate' && effect.targetProductName === prod.name) {
            user.dalant += effect.amount;
            user.history.unshift({
                date: new Date().toLocaleString(),
                desc: `효과 적용: ${effect.name}`,
                amount: effect.amount,
                type: 'dalant'
            });
            alert(`'${effect.name}' 효과가 적용되어 ${effect.amount}달란트를 환급받았습니다!`);
        }
    });

    saveData();
}

function addProduct() {
    const nameEl = document.getElementById('new-prod-name');
    const priceEl = document.getElementById('new-prod-price');
    const typeEl = document.getElementById('new-prod-type');
    const rateEl = document.getElementById('new-prod-rate');

    const name = nameEl.value;
    const price = parseInt(priceEl.value);
    const type = typeEl.value;
    const rate = parseInt(rateEl.value);

    if (!name || isNaN(price)) {
        alert('상품명과 가격을 입력해주세요.');
        return;
    }

    data.products.push({ id: Date.now(), name, price, type, rate });
    saveData();
    
    // 입력창 초기화
    nameEl.value = '';
    priceEl.value = '';
    rateEl.value = '0';
}

function deleteProduct(index) {
    if(confirm('정말 삭제하시겠습니까?')) {
        data.products.splice(index, 1);
        saveData();
    }
}

// --- 기능 5: 관리자 지급 ---
function adminTransaction() {
    const targetEl = document.getElementById('admin-user-select');
    const amountEl = document.getElementById('admin-amount');
    const reasonEl = document.getElementById('admin-reason');
    const currencyEl = document.getElementById('admin-currency-select');

    const target = targetEl.value;
    const amount = parseInt(amountEl.value);
    const reason = reasonEl.value;
    const currencyType = currencyEl.value;

    if (isNaN(amount) || !reason) {
        alert('금액과 사유를 입력해주세요.');
        return;
    }

    let currencyName = '';
    if (currencyType === 'dalant') currencyName = '달란트';
    else if (currencyType === 'mileage') currencyName = '마일리지';
    else {
        const c = data.customCurrencies.find(x => x.id == currencyType);
        currencyName = c ? c.name : '알수없음';
    }

    const targets = target === 'all' ? USERS : [target];

    targets.forEach(name => {
        const user = data.users[name];
        if (currencyType === 'dalant') {
            user.dalant += amount;
        } else if (currencyType === 'mileage') {
            user.mileage += amount;
        } else {
            // 커스텀 재화
            const current = user.customBalances[currencyType] || 0;
            user.customBalances[currencyType] = current + amount;
            // 음수 방지 (선택사항)
            if (user.customBalances[currencyType] < 0) user.customBalances[currencyType] = 0;
        }

        data.users[name].history.unshift({
            date: new Date().toLocaleString(),
            desc: `관리자: ${reason}`,
            amount: amount,
            type: currencyName
        });
    });

    saveData();
    alert('적용되었습니다.');
    amountEl.value = '';
    reasonEl.value = '';
}

// --- 기능 1: 효과 시스템 (신규) ---

function renderDefinedEffects() {
    const list = document.getElementById('defined-effects-list');
    const effectSelect = document.getElementById('effect-id-select');
    if (!list || !effectSelect) return;

    list.innerHTML = '';
    effectSelect.innerHTML = '';

    data.definedEffects.forEach(effect => {
        // Populate list in admin panel
        const div = document.createElement('div');
        div.className = 'card';
        div.innerHTML = `
            <span><b>${effect.name}</b> (상품: ${effect.targetProductName}, 환급액: ${effect.amount})</span>
            <button class="btn-danger" style="font-size:0.7em" onclick="deleteDefinedEffect(${effect.id})">삭제</button>
        `;
        list.appendChild(div);

        // Populate select dropdown for applying to user
        effectSelect.add(new Option(`${effect.name} (${effect.targetProductName})`, effect.id));
    });
}

function createEffect() {
    const name = document.getElementById('new-effect-name').value;
    const type = document.getElementById('new-effect-type').value;
    const targetProductName = document.getElementById('new-effect-product-target').value;
    const amount = parseInt(document.getElementById('new-effect-amount').value);

    if (!name) {
        alert('효과 이름을 입력해주세요.');
        return;
    }

    const newEffect = {
        id: Date.now(),
        name,
        type,
        targetProductName,
        amount: isNaN(amount) ? 0 : amount
    };

    data.definedEffects.push(newEffect);
    saveData();
    alert('새로운 효과가 생성되었습니다.');

    document.getElementById('new-effect-name').value = '';
    document.getElementById('new-effect-amount').value = '';
}

function deleteDefinedEffect(effectId) {
    if (confirm('이 효과 정의를 삭제하시겠습니까? 사용자에게 적용된 효과도 모두 사라집니다.')) {
        // Delete the effect definition
        data.definedEffects = data.definedEffects.filter(e => e.id !== effectId);
        // Remove this effect from all users
        USERS.forEach(name => {
            if (data.users[name] && data.users[name].effects) {
                data.users[name].effects = data.users[name].effects.filter(id => id !== effectId);
            }
        });
        saveData();
    }
}

function applyEffectToUser() {
    const targetUser = document.getElementById('effect-user-select').value;
    const effectId = parseInt(document.getElementById('effect-id-select').value);

    if (!targetUser || isNaN(effectId)) {
        alert('사용자와 효과를 선택해주세요.');
        return;
    }

    const user = data.users[targetUser];
    if (user.effects.includes(effectId)) {
        alert('이미 적용된 효과입니다.');
        return;
    }

    user.effects.push(effectId);
    saveData();
    alert(`${targetUser}님에게 효과가 적용되었습니다.`);
}

function removeEffect(name, effectId) {
    if(confirm('사용자에게 적용된 효과를 삭제하시겠습니까?')) {
        const user = data.users[name];
        if (user && user.effects) {
            user.effects = user.effects.filter(id => id !== effectId);
            saveData();
        }
    }
}

function toggleEffectTarget() {
    // This is a placeholder for future expansion if other effect types are added.
    const type = document.getElementById('new-effect-type').value;
    const wrapper = document.getElementById('effect-target-wrapper');
    if (type === 'simple_tag') {
        wrapper.style.display = 'none';
    } else {
        wrapper.style.display = 'block';
    }
}

// --- 기능: 의무 시스템 ---
function createDuty() {
    const nameEl = document.getElementById('new-duty-name');
    const amountEl = document.getElementById('new-duty-reward-amount');
    const currencyEl = document.getElementById('new-duty-reward-currency');

    const name = nameEl.value;
    const amount = parseInt(amountEl.value) || 0;
    const currency = currencyEl.value;
    const currencyName = currencyEl.options[currencyEl.selectedIndex].text;

    if (!name) {
        alert('의무 이름을 입력해주세요.');
        return;
    }

    data.duties.push({
        id: Date.now(),
        name,
        reward: { amount, currency, currencyName }
    });

    saveData();
    alert('새로운 의무가 생성되었습니다.');
    nameEl.value = '';
    amountEl.value = '';
}

function renderDefinedDuties() {
    const list = document.getElementById('defined-duties-list');
    const dutySelect = document.getElementById('duty-id-select');
    if (!list || !dutySelect) return;

    list.innerHTML = '';
    dutySelect.innerHTML = '';

    data.duties.forEach(duty => {
        const rewardText = duty.reward.amount > 0 ? `(보상: ${duty.reward.amount} ${duty.reward.currencyName})` : '(보상 없음)';
        const div = document.createElement('div');
        div.className = 'card';
        div.innerHTML = `<span><b>${duty.name}</b> ${rewardText}</span>`;
        list.appendChild(div);

        dutySelect.add(new Option(`${duty.name} ${rewardText}`, duty.id));
    });
}

function assignDuty() {
    const target = document.getElementById('duty-user-select').value;
    const dutyId = parseInt(document.getElementById('duty-id-select').value);

    if (isNaN(dutyId)) {
        alert('부여할 의무를 선택해주세요.');
        return;
    }

    const targets = target === 'all' ? USERS : [target];
    targets.forEach(name => {
        const user = data.users[name];
        if (!user.duties.includes(dutyId)) {
            user.duties.push(dutyId);
        }
    });

    saveData();
    alert('의무가 부여되었습니다.');
}

function completeDuty(userName, dutyIndex) {
    const user = data.users[userName];
    const dutyId = user.duties[dutyIndex];
    const duty = data.duties.find(d => d.id === dutyId);

    if (!duty) {
        alert('알 수 없는 의무입니다. 목록에서 제거합니다.');
        user.duties.splice(dutyIndex, 1);
        saveData();
        return;
    }

    // 보상 지급
    if (duty.reward && duty.reward.amount > 0) {
        const { amount, currency, currencyName } = duty.reward;
        
        if (currency === 'dalant') {
            user.dalant += amount;
        } else if (currency === 'mileage') {
            user.mileage += amount;
        } else {
            user.customBalances[currency] = (user.customBalances[currency] || 0) + amount;
        }

        user.history.unshift({
            date: new Date().toLocaleString(),
            desc: `의무 완료: ${duty.name}`,
            amount: amount,
            type: currencyName
        });
        alert(`${userName}님이 '${duty.name}' 의무를 완료하여 ${amount} ${currencyName} 보상을 받았습니다!`);
    } else {
        alert(`${userName}님이 '${duty.name}' 의무를 완료했습니다!`);
    }

    // 목록에서 의무 제거
    user.duties.splice(dutyIndex, 1);
    saveData();
}

function removeDuty(userName, dutyIndex) {
    if (confirm('이 의무를 목록에서 삭제하시겠습니까?')) {
        data.users[userName].duties.splice(dutyIndex, 1);
        saveData();
    }
}

// --- 기능: 커스텀 재화 관리 ---
function createCurrency() {
    const name = document.getElementById('new-currency-name').value;
    const desc = document.getElementById('new-currency-desc').value;
    const useMileage = document.getElementById('new-currency-mileage').checked;

    if (!name) {
        alert('재화 이름을 입력해주세요.');
        return;
    }

    data.customCurrencies.push({
        id: Date.now(),
        name,
        desc,
        useMileage
    });
    saveData();
    alert(`'${name}' 재화가 생성되었습니다.`);
    document.getElementById('new-currency-name').value = '';
    document.getElementById('new-currency-desc').value = '';
    document.getElementById('new-currency-mileage').checked = false;
}

function renderCurrencies() {
    const list = document.getElementById('currency-list');
    if (!list) return;
    list.innerHTML = '';
    data.customCurrencies.forEach(curr => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.fontSize = '0.9em';
        div.innerHTML = `<b>${curr.name}</b>: ${curr.desc} <br> (마일리지 적립: ${curr.useMileage ? 'O' : 'X'})`;
        list.appendChild(div);
    });
}

// --- 유틸리티 ---
function showTab(tabId, event) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    if(event) event.target.classList.add('active');
}

function showHistory(name) {
    const modal = document.getElementById('history-modal');
    const list = document.getElementById('modal-list');
    const title = document.getElementById('modal-title');
    
    title.innerText = `${name}님의 거래 내역`;
    list.innerHTML = '';
    
    data.users[name].history.forEach(h => {
        const li = document.createElement('li');
        li.className = 'history-item';
        const color = h.amount > 0 ? 'blue' : 'red';
        const unit = h.type === 'dalant' ? '달란트' : 'M';
        li.innerHTML = `
            <span style="color:#888; font-size:0.8em;">${h.date}</span><br>
            ${h.desc} <span style="color:${color}; float:right; font-weight:bold;">${h.amount > 0 ? '+' : ''}${h.amount} ${unit}</span>
        `;
        list.appendChild(li);
    });

    modal.style.display = 'flex';
}

function closeModal(e) {
    if (e.target.id === 'history-modal') {
        e.target.style.display = 'none';
    }
}

function resetSystem() {
    if (confirm('정말 모든 데이터를 초기화하시겠습니까? 복구할 수 없습니다.')) {
        localStorage.removeItem('dalantSystem');
        location.reload();
    }
}

// --- 초기 실행 ---
loadData();
checkSalary();
renderAll();
