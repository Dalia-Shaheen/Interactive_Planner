// --- إعدادات عامة للرسم البياني ---
Chart.defaults.font.family = "'Tajawal', sans-serif";
Chart.defaults.color = '#64748b';
let mainChart;

// --- حالة التطبيق (State Management) ---
// هذه القيم الافتراضية، وسيتم استبدالها بما في الذاكرة
let appState = {
    income: 5000,
    expenses: 3000,
    initial: 10000,
    rate: 8,
    years: 15,
    currency: 'USD', // USD, EGP, SAR
    goals: [] // قائمة الأهداف
};

// --- إعدادات العملات ---
const currencyConfig = {
    'USD': { locale: 'en-US', currency: 'USD' },
    'EGP': { locale: 'ar-EG', currency: 'EGP' },
    'SAR': { locale: 'ar-SA', currency: 'SAR' }
};

// --- دالة التنسيق المالي (تحترم العملة المختارة) ---
const formatMoney = (amount) => {
    const config = currencyConfig[appState.currency];
    return new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.currency,
        maximumFractionDigits: 0
    }).format(amount);
};

// --- 1. الحفظ في الذاكرة (LocalStorage) ---
function saveToLocal() {
    localStorage.setItem('FinClarityData_V3', JSON.stringify(appState));
}

// --- 2. الاسترجاع من الذاكرة ---
function loadFromLocal() {
    const saved = localStorage.getItem('FinClarityData_V3');
    if (saved) {
        appState = { ...appState, ...JSON.parse(saved) };
        
        // تحديث قيم الـ Inputs في الشاشة لتطابق الذاكرة
        document.getElementById('income').value = appState.income;
        document.getElementById('expenses').value = appState.expenses;
        document.getElementById('initial').value = appState.initial;
        document.getElementById('rate').value = appState.rate;
        document.getElementById('years').value = appState.years;
        document.getElementById('currency-selector').value = appState.currency;
    }
}

// --- 3. المحرك الرئيسي (حساب + رسم + تحديث واجهة) ---
function calculateAndRender() {
    // أخذ القيم الحالية من الـ Inputs (في حال عدلها المستخدم)
    appState.income = parseFloat(document.getElementById('income').value);
    appState.expenses = parseFloat(document.getElementById('expenses').value);
    appState.initial = parseFloat(document.getElementById('initial').value);
    appState.rate = parseFloat(document.getElementById('rate').value);
    appState.years = parseInt(document.getElementById('years').value);

    // تحديث النصوص (Badges) بجانب الأشرطة
    document.getElementById('val-income').innerText = formatMoney(appState.income);
    document.getElementById('val-expenses').innerText = formatMoney(appState.expenses);
    document.getElementById('val-initial').innerText = formatMoney(appState.initial);
    document.getElementById('val-rate').innerText = appState.rate + '%';
    document.getElementById('val-years').innerText = appState.years + ' سنة';

    // الرياضيات المالية
    const monthlySavings = appState.income - appState.expenses;
    const annualContrib = monthlySavings * 12;
    const r = appState.rate / 100;

    let balance = appState.initial;
    let invested = appState.initial;
    
    const labels = [];
    const wealthData = [];
    const investedData = [];

    for(let i=0; i<=appState.years; i++) {
        labels.push('سنة ' + i);
        wealthData.push(balance);
        investedData.push(invested);
        
        if(i < appState.years) {
            balance = (balance + annualContrib) * (1 + r);
            invested += annualContrib;
        }
    }

    // تحديث الأرقام العلوية (KPIs)
    document.getElementById('kpi-savings').innerText = formatMoney(monthlySavings);
    document.getElementById('kpi-invested').innerText = formatMoney(invested);
    document.getElementById('kpi-total').innerText = formatMoney(balance);
    
    // تلوين الادخار بالأحمر إذا كان سالباً
    document.getElementById('kpi-savings').style.color = monthlySavings < 0 ? '#ef4444' : '#0f172a';

    // تحديث الرسم البياني
    updateChart(labels, wealthData, investedData);

    // حفظ تلقائي
    saveToLocal();
}

// --- 4. دالة الرسم البياني ---
function updateChart(labels, wealthData, investedData) {
    const ctx = document.getElementById('mainChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0,0,0,400);
    gradient.addColorStop(0, 'rgba(37, 99, 235, 0.2)');
    gradient.addColorStop(1, 'rgba(37, 99, 235, 0)');

    if(mainChart) mainChart.destroy();

    mainChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'الثروة المتوقعة',
                    data: wealthData,
                    borderColor: '#2563eb',
                    backgroundColor: gradient,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'رأس المال المستثمر',
                    data: investedData,
                    borderColor: '#cbd5e1',
                    borderDash: [5,5],
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleFont: { family: 'Tajawal' },
                    callbacks: {
                        label: function(ctx) {
                            return ctx.dataset.label + ': ' + formatMoney(ctx.raw);
                        }
                    }
                }
            },
            scales: {
                y: { grid: { color: '#f1f5f9' }, ticks: { callback: v => formatMoney(v) }, border: {display:false} },
                x: { grid: { display:false }, border: {display:false} }
            }
        }
    });
}

// --- 5. إدارة قائمة الأهداف ---
function renderGoals() {
    const list = document.getElementById('goals-list');
    const emptyMsg = document.getElementById('empty-goals-msg');
    
    list.innerHTML = ''; // مسح القائمة لإعادة رسمها

    if (appState.goals.length === 0) {
        emptyMsg.style.display = 'block';
    } else {
        emptyMsg.style.display = 'none';
        appState.goals.forEach((goal, index) => {
            const li = document.createElement('li');
            li.className = 'goal-item';
            li.innerHTML = `
                <span><i class="fa-solid fa-check-circle" style="color:#10b981; margin-left:8px;"></i> ${goal}</span>
                <button class="delete-goal" onclick="deleteGoal(${index})"><i class="fa-solid fa-trash"></i></button>
            `;
            list.appendChild(li);
        });
    }
}

function addGoal() {
    const input = document.getElementById('new-goal-text');
    const text = input.value.trim();
    if (text) {
        appState.goals.push(text);
        saveToLocal();
        renderGoals();
        input.value = ''; // تفريغ الحقل
    }
}

// جعل دالة الحذف متاحة عالمياً (Global)
window.deleteGoal = function(index) {
    if(confirm('هل أنت متأكد من حذف هذا الهدف؟')) {
        appState.goals.splice(index, 1);
        saveToLocal();
        renderGoals();
    }
};

// --- 6. عند بدء التشغيل (Initialization) ---
document.addEventListener('DOMContentLoaded', () => {
    
    // استرجاع البيانات القديمة
    loadFromLocal();
    
    // رسم الواجهة بالأرقام المسترجعة
    calculateAndRender();
    renderGoals();

    // -- تعريف الأحداث (Event Listeners) --

    // 1. مراقبة تغييرات الـ Sliders
    document.querySelectorAll('input[type=range]').forEach(input => {
        input.addEventListener('input', calculateAndRender);
    });

    // 2. التنقل بين الصفحات (Tabs)
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.view-section');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(n => n.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            item.classList.add('active');
            document.getElementById(item.dataset.target).classList.add('active');
        });
    });

    // 3. أزرار الأهداف
    document.getElementById('btn-add-goal').addEventListener('click', addGoal);
    
    // 4. زر الطباعة (Dashboard Print)
    document.getElementById('btn-print-dashboard').addEventListener('click', () => {
        window.print();
    });

    // 5. زر حفظ الإعدادات
    document.getElementById('btn-save-settings').addEventListener('click', () => {
        const newCurrency = document.getElementById('currency-selector').value;
        appState.currency = newCurrency;
        saveToLocal();
        calculateAndRender(); // إعادة حساب وتحديث العملة في الشارت
        alert('تم حفظ الإعدادات بنجاح!');
        // العودة للصفحة الرئيسية
        document.querySelector('[data-target="dashboard-section"]').click();
    });
});