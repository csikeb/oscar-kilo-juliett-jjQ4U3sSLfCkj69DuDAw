//==================================================
// 1. シード付き擬似乱数生成器 (PRNG) - Xorshift
//==================================================

function seededRandom(seed) {
    let x = (seed === 0) ? 1 : seed; 
    
    return function() {
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        return (x >>> 0) / 4294967296; // 2^32
    };
}


//==================================================
// 2. おみくじのデータとロジック
//==================================================

const omikujiResults = [
    { name: "大吉", weight: 15, message: "🎉 今日は最高の日です！幸運があなたを包みます！", class: "great-luck" },
    { name: "中吉", weight: 25, message: "👍 まずまずの良い日です。行動が吉と出ます。", class: "mid-luck" },
    { name: "小吉", weight: 20, message: "😊 小さな幸せがたくさん。着実に前に進みましょう。", class: "minor-luck" },
    { name: "吉", weight: 20, message: "✨ 平均より少し良い運勢。努力次第で大吉に変わります。", class: "minor-luck" },
    { name: "末吉", weight: 10, message: "😌 運気は停滞気味。慎重に行動すれば、問題ありません。", class: "poor-luck" },
    { name: "凶", weight: 7, message: "☔ ついてない日もありますよね。無理せず、明日に備えましょう。", class: "bad-luck" },
    { name: "大凶", weight: 3, message: "⚠️ 大凶！ただし、これ以上悪くなりません。ここから上昇あるのみ！", class: "worst-luck" }
];

const ERROR_RESULT = { 
    name: "エラー", 
    message: "生年月日が間違っているようです。入力内容を確認してください。", 
    class: "error-luck" 
};

const totalWeight = omikujiResults.reduce((sum, result) => sum + result.weight, 0);


// --- テンキー入力制御とエラー表示 ---

const BIRTHDATE_FIELD = document.getElementById('birthdate-display');

function resetErrorState() {
    // エラー表示機能は削除したため、空のまま
}

/**
 * テンキーからの数字入力を処理する
 */
function inputKey(number) {
    let currentValue = BIRTHDATE_FIELD.value;
    if (currentValue.length < 8) {
        BIRTHDATE_FIELD.value = currentValue + number;
        resetErrorState();
    }
}

/**
 * 最後の数字を削除する
 */
function deleteKey() {
    let currentValue = BIRTHDATE_FIELD.value;
    BIRTHDATE_FIELD.value = currentValue.slice(0, -1);
    resetErrorState();
}

/**
 * 入力全体をクリアする (Cボタンの機能)
 */
function clearInput() {
    // Cボタンは入力クリア機能として、valueを空にしplaceholder("YYYYMMDD")を表示
    BIRTHDATE_FIELD.value = ""; 
    resetErrorState();
}

/**
 * 入力された日付文字列が有効かどうかをチェックする
 */
function isValidDate(dateStr) {
    if (dateStr.length !== 8) return false;
    
    const year = parseInt(dateStr.substring(0, 4), 10);
    const month = parseInt(dateStr.substring(4, 6), 10);
    const day = parseInt(dateStr.substring(6, 8), 10);

    const currentYear = new Date().getFullYear();
    // 誕生日は未来の日付にならないため、現在の年を超える場合は無効
    if (year < 1900 || year > currentYear) return false;
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;

    // JavaScriptのDateオブジェクトで妥当性を確認
    const date = new Date(year, month - 1, day);
    
    return date.getFullYear() === year &&
           date.getMonth() === month - 1 &&
           date.getDate() === day;
}


// --- メインロジック ---

function calculateOmikujiResult(dateStr) {
    // 生年月日が有効でない場合はエラー結果を返す
    if (!isValidDate(dateStr)) {
        return ERROR_RESULT;
    }
    
    // --- シード値の生成 ---
    
    const birthdateStr = dateStr;
    const today = new Date();
    const todayStr = today.getFullYear().toString() + 
                     (today.getMonth() + 1).toString().padStart(2, '0') + 
                     today.getDate().toString().padStart(2, '0');
    
    let seedString = birthdateStr + todayStr;
    let seed = 2166136261;
    const max_int = 4294967296;

    for (let i = 0; i < seedString.length; i++) {
        seed ^= seedString.charCodeAt(i);
        seed *= 16777619;
        seed %= max_int;
    }
    seed = seed || 1; 

    // --- 乱数の生成と結果の決定 ---
    const randFunc = seededRandom(seed);
    const randomValue = randFunc(); 
    const targetValue = randomValue * totalWeight; 

    let cumulativeWeight = 0;
    let selectedResult = null; 
    
    for (const item of omikujiResults) {
        cumulativeWeight += item.weight;
        if (targetValue < cumulativeWeight) {
            selectedResult = item; 
            break;
        }
    }
    return selectedResult;
}


function drawOmikuji() {
    const dateStr = BIRTHDATE_FIELD.value;
    
    const resultElement = document.getElementById('omikuji-result');
    const messageElement = document.getElementById('omikuji-message');
    const loadingElement = document.getElementById('omikuji-loading');

    // 1. エラー状態をリセット
    resetErrorState();
    
    // 2. 結果表示エリアの初期化
    resultElement.textContent = "";
    resultElement.style.opacity = 0;
    messageElement.textContent = "";
    messageElement.style.opacity = 0;
    loadingElement.style.display = 'block';
    resultElement.className = 'result-text';
    
    // 3. 2秒後に結果を表示する
    setTimeout(() => {
        const finalResult = calculateOmikujiResult(dateStr);

        loadingElement.style.display = 'none';
        
        // 結果名を表示
        resultElement.textContent = finalResult.name;
        resultElement.className = `result-text ${finalResult.name} ${finalResult.class}`; 
        resultElement.style.opacity = 1; 

        // メッセージを少し遅れて表示
        setTimeout(() => {
            messageElement.textContent = finalResult.message;
            messageElement.style.opacity = 1;
        }, 500);
        
    }, 2000); 
}

/**
 * リセットボタン用関数：結果表示をクリアし、入力値を初期値に戻す。
 */
function clearResults(clearInputFlag = true) {
    const resultElement = document.getElementById('omikuji-result');
    const messageElement = document.getElementById('omikuji-message');
    const loadingElement = document.getElementById('omikuji-loading');
    
    // 結果とメッセージを非表示・クリア
    resultElement.textContent = "";
    resultElement.style.opacity = 0;
    resultElement.className = 'result-text';
    messageElement.textContent = "";
    messageElement.style.opacity = 0;
    loadingElement.style.display = 'none';

    // 入力値とエラーをリセット
    if (clearInputFlag) {
        // リセット時は初期値 "20010511" を再設定
        BIRTHDATE_FIELD.value = "20010511"; 
    }
    resetErrorState();
}

