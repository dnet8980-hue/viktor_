// ===== Система аутентификации =====
class PlatformAuth {
    constructor() {
        this.currentUser = this.loadCurrentUser();
    }

    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(16);
    }

    register(name, school, email, password) {
        const users = JSON.parse(localStorage.getItem('platform_users') || '{}');
        
        if (users[email]) {
            return false;
        }

        users[email] = {
            id: Date.now() + Math.random(),
            name,
            school,
            email,
            password: this.hashPassword(password),
            createdAt: new Date().toISOString()
        };

        localStorage.setItem('platform_users', JSON.stringify(users));
        return true;
    }

    login(email, password) {
        const users = JSON.parse(localStorage.getItem('platform_users') || '{}');
        const user = users[email];

        if (!user || user.password !== this.hashPassword(password)) {
            return false;
        }

        this.currentUser = { 
            id: user.id,
            name: user.name,
            email: user.email,
            school: user.school
        };
        localStorage.setItem('platform_current_user', JSON.stringify(this.currentUser));
        return true;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('platform_current_user');
    }

    loadCurrentUser() {
        const userJson = localStorage.getItem('platform_current_user');
        return userJson ? JSON.parse(userJson) : null;
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }
}

// ===== Система управления тестами =====
class TestManager {
    constructor() {
        this.currentTest = null;
    }

    getAllTests() {
        const tests = JSON.parse(localStorage.getItem('platform_tests') || '[]');
        return tests;
    }

    getPublishedTests() {
        return this.getAllTests().filter(test => test.published);
    }

    getUserTests(username) {
        const allTests = this.getAllTests();
        console.log('🔍 Looking for tests with creator:', username);
        console.log('📊 Total tests in storage:', allTests.length);
        console.log('All tests:', allTests);
        
        const userTests = allTests.filter(test => test.creator === username);
        console.log('✅ Found user tests:', userTests.length);
        return userTests;
    }

    createTest(testData) {
        const tests = this.getAllTests();
        const newTest = {
            id: Date.now().toString(),
            ...testData,
            creator: auth.currentUser.email,
            createdAt: new Date().toISOString(),
            published: testData.published || false,
            results: []
        };
        
        console.log('✅ Creating new test:', newTest);
        tests.push(newTest);
        localStorage.setItem('platform_tests', JSON.stringify(tests));
        console.log('✅ Test saved. Total tests:', tests.length);
        return newTest;
    }

    updateTest(testId, updates) {
        const tests = this.getAllTests();
        const index = tests.findIndex(t => t.id === testId);
        
        if (index !== -1) {
            tests[index] = { ...tests[index], ...updates };
            localStorage.setItem('platform_tests', JSON.stringify(tests));
            return tests[index];
        }
        
        return null;
    }

    deleteTest(testId) {
        let tests = this.getAllTests();
        tests = tests.filter(t => t.id !== testId);
        localStorage.setItem('platform_tests', JSON.stringify(tests));
    }

    publishTest(testId) {
        return this.updateTest(testId, { published: true });
    }

    unpublishTest(testId) {
        return this.updateTest(testId, { published: false });
    }

    getTestById(testId) {
        return this.getAllTests().find(t => t.id === testId);
    }

    saveTestResult(testId, answers, score) {
        const tests = this.getAllTests();
        const testIndex = tests.findIndex(t => t.id === testId);
        
        if (testIndex !== -1) {
            const result = {
                userId: auth.currentUser.email,
                completedAt: new Date().toISOString(),
                answers,
                score
            };
            
            tests[testIndex].results.push(result);
            localStorage.setItem('platform_tests', JSON.stringify(tests));
            return result;
        }
        
        return null;
    }
}

// ===== Инициализация =====
const auth = new PlatformAuth();
const testManager = new TestManager();

// ===== Навигация =====
function navigateTo(page) {
    console.log(`navigateTo called with page: ${page}`);
    
    // Скрыть все страницы
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });

    // Показать выбранную страницу
    const pageId = `${page}-page`;
    console.log(`Looking for page with id: ${pageId}`);
    const targetPage = document.getElementById(pageId);
    console.log(`Page found:`, targetPage ? '✓ Yes' : '✗ No');
    
    if (targetPage) {
        targetPage.classList.add('active');
        console.log(`Added 'active' class to ${pageId}`);
    }

    // Обновить активный пункт меню
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.classList.remove('active');
    });

    // Scroll to top
    window.scrollTo(0, 0);
}

// ===== Система модалей =====
function showModal(title, content, confirmText = 'OK', onConfirm = null) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-overlay"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h2>${title}</h2>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary modal-cancel">Отмена</button>
                <button class="btn btn-primary modal-confirm">${confirmText}</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => modal.remove();

    modal.querySelector('.modal-close').onclick = closeModal;
    modal.querySelector('.modal-cancel').onclick = closeModal;
    modal.querySelector('.modal-confirm').onclick = () => {
        if (onConfirm) onConfirm();
        closeModal();
    };
    modal.querySelector('.modal-overlay').onclick = closeModal;
}

// ===== Модали логина/регистрации =====
function showLoginModal() {
    const content = `
        <div class="auth-form">
            <div class="form-group">
                <label>Имя пользователя:</label>
                <input type="text" id="login-username" placeholder="Введите имя пользователя">
            </div>
            <div class="form-group">
                <label>Пароль:</label>
                <input type="password" id="login-password" placeholder="Введите пароль">
            </div>
        </div>
    `;

    showModal('Вход', content, 'Войти', () => {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        if (!username || !password) {
            alert('Пожалуйста, заполните все поля');
            return;
        }

        const result = auth.login(username, password);
        if (result.success) {
            alert(result.message);
            updateNavigation();
            navigateTo('home');
        } else {
            alert(result.message);
        }
    });
}

function showRegisterModal() {
    const content = `
        <div class="auth-form">
            <div class="form-group">
                <label>Имя пользователя:</label>
                <input type="text" id="register-username" placeholder="Введите имя пользователя">
            </div>
            <div class="form-group">
                <label>Email:</label>
                <input type="email" id="register-email" placeholder="Введите email">
            </div>
            <div class="form-group">
                <label>Пароль:</label>
                <input type="password" id="register-password" placeholder="Введите пароль">
            </div>
            <div class="form-group">
                <label>Подтверждение пароля:</label>
                <input type="password" id="register-password-confirm" placeholder="Подтвердите пароль">
            </div>
        </div>
    `;

    showModal('Регистрация', content, 'Зарегистрироваться', () => {
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const passwordConfirm = document.getElementById('register-password-confirm').value;

        if (!username || !email || !password || !passwordConfirm) {
            alert('Пожалуйста, заполните все поля');
            return;
        }

        if (password !== passwordConfirm) {
            alert('Пароли не совпадают');
            return;
        }

        const result = auth.register(username, email, password);
        if (result.success) {
            alert(result.message);
            const loginResult = auth.login(username, password);
            if (loginResult.success) {
                updateNavigation();
                navigateTo('home');
            }
        } else {
            alert(result.message);
        }
    });
}

// ===== Обновление навигации =====
function updateNavigation() {
    const navButtons = document.querySelector('.nav-buttons');
    
    if (auth.isLoggedIn()) {
        navButtons.innerHTML = `
            <span style="color: var(--text-color); font-weight: 500;">Привет, ${auth.currentUser.name}!</span>
            <button class="btn btn-secondary btn-small" onclick="logout()">Выход</button>
        `;
    } else {
        navButtons.innerHTML = `
            <button class="btn btn-secondary btn-small" onclick="handleLogin()">Вход</button>
            <button class="btn btn-primary btn-small" onclick="handleSignup()">Регистрация</button>
        `;
    }
}

function logout() {
    auth.logout();
    updateNavigation();
    navigateTo('home');
}

function handleLogin() {
    if (auth.isLoggedIn()) {
        alert(`Вы уже вошли как: ${auth.currentUser.name}`);
    } else {
        const modal = document.getElementById('loginModal');
        if (modal) {
            modal.style.display = 'block';
        }
    }
}

function handleSignup() {
    if (auth.isLoggedIn()) {
        alert(`Вы уже зарегистрированы как: ${auth.currentUser.name}`);
    } else {
        const modal = document.getElementById('registerModal');
        if (modal) {
            modal.style.display = 'block';
        }
    }
}

// ===== Создание теста =====
function initCreatePage() {
    const form = document.getElementById('test-creation-form');
    const addQuestionBtn = document.getElementById('add-question-btn');

    if (addQuestionBtn) {
        addQuestionBtn.onclick = () => {
            const questionsContainer = document.getElementById('questions-container');
            const questionCount = questionsContainer.children.length + 1;
            
            const questionBlock = document.createElement('div');
            questionBlock.className = 'question-block';
            questionBlock.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <h4 style="margin: 0;">Вопрос ${questionCount}</h4>
                    <button type="button" class="btn btn-small" style="background: #ef4444; color: white; border: none;" onclick="this.parentElement.parentElement.remove()">Удалить вопрос</button>
                </div>
                <div class="form-group">
                    <label>Текст вопроса:</label>
                    <input type="text" class="question-text" placeholder="Введите текст вопроса" required>
                </div>
                <div style="background: #f0f4ff; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                    <label style="font-weight: 600; color: #5865f2; margin-bottom: 12px; display: block;">Варианты ответов:</label>
                    <div class="answers-list"></div>
                    <button type="button" class="btn btn-secondary btn-small" onclick="addAnswer(this)">+ Добавить вариант</button>
                </div>
            `;
            
            questionsContainer.appendChild(questionBlock);

            // Добавить первый вариант ответа
            const addBtn = questionBlock.querySelector('.btn-secondary');
            addAnswer(addBtn);
        };
    }

    if (form) {
        form.onsubmit = (e) => {
            e.preventDefault();

            if (!auth.isLoggedIn()) {
                alert('Пожалуйста, войдите в систему');
                return;
            }

            const title = document.getElementById('test-title').value.trim();
            const description = document.getElementById('test-description').value.trim();
            const subject = document.getElementById('test-subject').value;
            const level = document.getElementById('test-level').value;
            const publishNow = document.getElementById('publish-now').checked;

            // Валидация основной информации
            if (!title) {
                alert('❌ Ошибка: Пожалуйста, введите название теста');
                return;
            }

            if (!description) {
                alert('❌ Ошибка: Пожалуйста, введите описание теста');
                return;
            }

            if (!subject) {
                alert('❌ Ошибка: Пожалуйста, выберите предмет');
                return;
            }

            const questions = [];
            let questionErrors = [];

            document.querySelectorAll('.question-block').forEach((block, index) => {
                const questionText = block.querySelector('.question-text').value.trim();
                const answers = [];
                let hasCorrectAnswer = false;

                block.querySelectorAll('.answer-item').forEach(item => {
                    const answerText = item.querySelector('.answer-text').value.trim();
                    const isCorrect = item.querySelector('.is-correct').checked;
                    
                    if (answerText) {
                        answers.push({ text: answerText, correct: isCorrect });
                        if (isCorrect) hasCorrectAnswer = true;
                    }
                });

                if (!questionText) {
                    questionErrors.push(`Вопрос ${index + 1}: Введите текст вопроса`);
                } else if (answers.length === 0) {
                    questionErrors.push(`Вопрос ${index + 1}: Добавьте варианты ответов`);
                } else if (!hasCorrectAnswer) {
                    questionErrors.push(`Вопрос ${index + 1}: Отметьте один из ответов как правильный ✓`);
                } else {
                    questions.push({ text: questionText, answers });
                }
            });

            // Проверка вопросов
            if (questions.length === 0) {
                if (questionErrors.length > 0) {
                    alert('❌ Ошибки в вопросах:\n\n' + questionErrors.join('\n'));
                } else {
                    alert('❌ Ошибка: Добавьте хотя бы один вопрос с ответами');
                }
                return;
            }

            const newTest = testManager.createTest({
                title,
                description,
                subject,
                level,
                questions,
                published: publishNow
            });

            alert(`✅ Тест "${title}" успешно создан!\n\n📊 Вопросов: ${questions.length}\n${publishNow ? '🌍 Опубликован и доступен всем' : '🔒 Сохранен как черновик. Опубликуйте в "Мои тесты"'}`);
            form.reset();
            document.getElementById('questions-container').innerHTML = '';

            if (publishNow) {
                navigateTo('home');
            } else {
                navigateTo('my-tests');
            }
        };
    }
}

// ===== ИИ Генератор тестов =====
const aiTestGenerator = {
    // База вопросов для разных предметов и тем
    questionBases: {
        russian: {
            'Глаголы': [
                { q: 'Какой род у глагола "говорить" в прошедшем времени "говорил"?', a: ['Мужской', 'Женский', 'Средний', 'Не имеет'], c: 0 },
                { q: 'Что обозначает глагол?', a: ['Предмет', 'Действие', 'Признак', 'Количество'], c: 1 },
                { q: 'Сколько спряжений в русском языке?', a: ['1', '2', '3', '4'], c: 1 },
                { q: 'Какой вид имеет глагол "написать"?', a: ['Несовершенный', 'Совершенный', 'Переходный', 'Непереходный'], c: 1 },
                { q: 'В каком наклонении глагол выражает приказ?', a: ['Изъявительное', 'Условное', 'Повелительное', 'Желательное'], c: 2 },
            ],
            'Литература': [
                { q: 'Кто написал "Война и мир"?', a: ['Достоевский', 'Толстой', 'Пушкин', 'Лермонтов'], c: 1 },
                { q: 'Какой жанр "Евгений Онегин"?', a: ['Роман', 'Поэма', 'Рассказ', 'Драма'], c: 1 },
                { q: 'В каком веке жил Александр Пушкин?', a: ['XVII', 'XVIII', 'XIX', 'XX'], c: 2 },
                { q: 'Кто автор "Преступления и наказания"?', a: ['Толстой', 'Достоевский', 'Гоголь', 'Тургенев'], c: 1 },
                { q: 'Сколько частей в романе "Война и мир"?', a: ['3', '4', '5', '6'], c: 1 },
            ]
        },
        math: {
            'Алгебра': [
                { q: 'Чему равен корень из 144?', a: ['10', '11', '12', '13'], c: 2 },
                { q: 'Сколько решений у уравнения x² = 4?', a: ['1', '2', '3', 'Нет'], c: 1 },
                { q: 'Что такое дискриминант?', a: [ 'Коэффициент', 'Выражение b²-4ac', 'Корень уравнения', 'Переменная'], c: 1 },
                { q: '2³ = ?', a: ['6', '8', '9', '12'], c: 1 },
                { q: 'При умножении степеней показатели...?', a: ['Вычитаются', 'Складываются', 'Умножаются', 'Делятся'], c: 1 },
            ],
            'Геометрия': [
                { q: 'Сумма углов треугольника равна...?', a: ['90°', '180°', '360°', '270°'], c: 1 },
                { q: 'Сколько сторон у квадрата?', a: ['3', '4', '5', '6'], c: 1 },
                { q: 'Что такое медиана треугольника?', a: ['Линия угла', 'Линия из вершины к середине стороны', 'Линия между сторонами', 'Половина стороны'], c: 1 },
                { q: 'Диагонали прямоугольника...?', a: ['Не равны', 'Равны', 'Перпендикулярны', 'Параллельны'], c: 1 },
                { q: 'Площадь круга вычисляется по формуле...?', a: ['πr', '2πr', 'πr²', '2πr²'], c: 2 },
            ]
        },
        science: {
            'Биология': [
                { q: 'Какой газ выделяют растения при фотосинтезе?', a: ['Азот', 'Кислород', 'Углекислый газ', 'Водород'], c: 1 },
                { q: 'Сколько хромосом у человека?', a: ['23', '46', '64', '32'], c: 1 },
                { q: 'Что такое ДНК?', a: ['Белок', 'Жир', 'Нуклеиновая кислота', 'Углевод'], c: 2 },
                { q: 'Какой орган отвечает за кровообращение?', a: ['Мозг', 'Сердце', 'Легкие', 'Печень'], c: 1 },
                { q: 'Как называется наука о растениях?', a: ['Зоология', 'Ботаника', 'Экология', 'Генетика'], c: 1 },
            ],
            'Физика': [
                { q: 'Скорость света примерно...?', a: ['100 км/с', '300 км/ч', '300000 км/с', '3000 км/ч'], c: 2 },
                { q: 'Закон Ома гласит ...?', a: ['U=I*R', 'I=U/R', 'R=U*I', 'U=R/I'], c: 1 },
                { q: 'Единица силы в СИ...?', a: ['Ватт', 'Ньютон', 'Джоуль', 'Паскаль'], c: 1 },
                { q: 'Сколько килограммов в одном центнере?', a: ['10', '50', '100', '1000'], c: 2 },
                { q: 'Формула кинетической энергии...?', a: ['E=mgh', 'E=mv²', 'E=mv²/2', 'E=m*v'], c: 2 },
            ]
        },
        english: {
            'Грамматика': [
                { q: 'Present Simple образуется как...?', a: ['V+ing', 'V или V+s', 'Did+V', 'Will+V'], c: 1 },
                { q: '"I am" в Past Simple это...?', a: ['I was', 'I am', 'I will be', 'I have been'], c: 0 },
                { q: 'Как образуется прошедшее время regular глаголов?', a: ['V+ing', 'V+ed', 'Do+V', 'Did+V'], c: 1 },
                { q: 'Артикль "the" используется для...?', a: ['Неопредел. предметов', 'Конкретных предметов', 'Только множ. числа', 'Глаголов'], c: 1 },
                { q: '"Too", "also", "either" - это...?', a: ['Глаголы', 'Наречия добавления', 'Предлоги', 'Артикли'], c: 1 },
            ]
        },
        social: {
            'История': [
                { q: 'В каком году произошла Октябрьская революция?', a: ['1905', '1917', '1922', '1945'], c: 1 },
                { q: 'Кто был первым президентом США?', a: ['Джефферсон', 'Вашингтон', 'Линкольн', 'Рузвельт'], c: 1 },
                { q: 'В каком году началась Вторая мировая война?', a: ['1936', '1939', '1941', '1945'], c: 1 },
                { q: 'Великая Французская революция произошла в...?', a: ['1776', '1785', '1789', '1799'], c: 2 },
                { q: 'Какая столица России?', a: ['СПб', 'Москва', 'Казань', 'Новосибирск'], c: 1 },
            ],
            'География': [
                { q: 'Сколько материков на Земле?', a: ['5', '6', '7', '8'], c: 2 },
                { q: 'Самый большой океан это...?', a: ['Атлантический', 'Тихий', 'Индийский', 'Северный'], c: 1 },
                { q: 'Какая самая высокая гора в мире?', a: ['Эльбрус', 'К2', 'Эверест', 'Килиманджаро'], c: 2 },
                { q: 'Столица Франции это...?', a: ['Марсель', 'Лион', 'Париж', 'Ницца'], c: 2 },
                { q: 'На каком полюсе холоднее?', a: ['Северный', 'Южный', 'Одинаково', 'Меняется'], c: 1 },
            ]
        }
    },

    generateTest: function(subject, topic, count, level) {
        const questions = [];
        const base = this.questionBases[subject] || this.questionBases.russian;
        
        // Получить все вопросы из базы
        let allQuestions = [];
        for (let category in base) {
            allQuestions = allQuestions.concat(base[category]);
        }

        // Перемешать и взять нужное количество
        allQuestions = allQuestions.sort(() => Math.random() - 0.5).slice(0, Math.min(count, allQuestions.length));

        // Сформировать вопросы в правильном формате
        allQuestions.forEach(q => {
            questions.push({
                text: q.q,
                answers: q.a.map((text, idx) => ({
                    text: text,
                    correct: idx === q.c
                }))
            });
        });

        return questions;
    }
};

function initAiCreatePage() {
    const form = document.getElementById('ai-generation-form');
    
    if (form) {
        form.onsubmit = (e) => {
            e.preventDefault();

            if (!auth.isLoggedIn()) {
                alert('Пожалуйста, войдите в систему');
                return;
            }

            const subject = document.getElementById('ai-subject').value;
            const topic = document.getElementById('ai-topic').value.trim();
            const count = parseInt(document.getElementById('ai-question-count').value);
            const level = document.getElementById('ai-level').value;
            const publishNow = document.getElementById('ai-publish-now').checked;

            if (!subject || !topic) {
                alert('Пожалуйста, заполните все поля');
                return;
            }

            // Показать прогресс
            const button = form.querySelector('button[type="submit"]');
            const originalText = button.textContent;
            button.disabled = true;
            button.textContent = '⏳ Генерирую тест...';

            // Имитация загрузки
            setTimeout(() => {
                const questions = aiTestGenerator.generateTest(subject, topic, count, level);

                if (questions.length === 0) {
                    alert('❌ Не удалось сгенерировать вопросы');
                    button.disabled = false;
                    button.textContent = originalText;
                    return;
                }

                const newTest = testManager.createTest({
                    title: `${topic} (ИИ-тест)`,
                    description: `Автоматически созданный тест на основе: ${topic}`,
                    subject: subject,
                    level: level,
                    questions: questions,
                    published: publishNow,
                    isAiGenerated: true
                });

                alert(`✅ Тест успешно сгенерирован!\n\n📊 Вопросов: ${questions.length}\n${publishNow ? '🌍 Опубликован и доступен всем' : '🔒 Сохранен как черновик'}`);
                
                form.reset();
                button.disabled = false;
                button.textContent = originalText;

                if (publishNow) {
                    navigateTo('home');
                } else {
                    navigateTo('my-tests');
                }
            }, 1500);
        };
    }
}

function addAnswer(button) {
    const answersList = button.parentElement.querySelector('.answers-list');
    
    if (!answersList) {
        console.error('Контейнер .answers-list не найден');
        return;
    }

    const answerCount = answersList.children.length + 1;

    const answerItem = document.createElement('div');
    answerItem.className = 'answer-item';
    answerItem.innerHTML = `
        <input type="text" class="answer-text" placeholder="Вариант ${answerCount}" required>
        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; white-space: nowrap;">
            <input type="radio" class="is-correct" name="correct-${Date.now()}" style="cursor: pointer;">
            <span style="font-size: 12px; color: #666;">Правильный</span>
        </label>
        <button type="button" class="btn btn-small" style="background: #ef4444; color: white; border: none;" onclick="this.parentElement.remove()">×</button>
    `;

    answersList.appendChild(answerItem);
}

// ===== Каталог тестов =====
function initCatalogPage() {
    const searchInput = document.getElementById('catalog-search');
    const filterSelect = document.getElementById('test-filter');

    if (searchInput) {
        searchInput.oninput = () => updateCatalog();
    }

    if (filterSelect) {
        filterSelect.onchange = () => updateCatalog();
    }

    updateCatalog();
}

function updateCatalog() {
    const testsContainer = document.getElementById('tests-container');
    const searchValue = document.getElementById('catalog-search')?.value.toLowerCase() || '';
    const selectedSubject = document.getElementById('test-filter')?.value || '';

    let tests = testManager.getPublishedTests();

    // Фильтр по названию и описанию
    if (searchValue) {
        tests = tests.filter(test =>
            test.title.toLowerCase().includes(searchValue) ||
            test.description.toLowerCase().includes(searchValue)
        );
    }

    // Фильтр по предмету
    if (selectedSubject) {
        tests = tests.filter(test => test.subject === selectedSubject);
    }

    if (tests.length === 0) {
        testsContainer.innerHTML = '<div class="empty-message"><p>Нет доступных тестов</p></div>';
        return;
    }

    testsContainer.innerHTML = tests.map(test => `
        <div class="test-card">
            <div class="test-card-header">
                <div class="test-card-title">${test.title}</div>
                <div class="test-card-author">Автор: ${test.creator}</div>
                <span class="test-card-subject">${test.subject}</span>
            </div>
            <div class="test-card-body">
                <div class="test-card-description">${test.description}</div>
                <div class="test-card-stats">
                    <span>📝 ${test.questions.length} вопросов</span>
                    <span>⭐ ${test.level}</span>
                    <span>👥 ${test.results.length} прошли</span>
                </div>
            </div>
            <div class="test-card-footer">
                <button class="btn btn-primary btn-small" onclick="startTest('${test.id}')">Начать тест</button>
            </div>
        </div>
    `).join('');
}

// ===== Мои тесты =====
function initMyTestsPage() {
    updateMyTests();
}

function updateMyTests() {
    console.log('📋 updateMyTests called');
    console.log('Is logged in:', auth.isLoggedIn());
    
    if (!auth.isLoggedIn()) {
        document.getElementById('my-tests-container').innerHTML = '<div class="empty-message"><p>Пожалуйста, <a href="javascript:handleLogin()">войдите</a> в систему</p></div>';
        return;
    }

    const userEmail = auth.currentUser.email;
    console.log('Current user email:', userEmail);
    
    const tests = testManager.getUserTests(userEmail);
    console.log('User tests found:', tests.length);
    console.log('Tests:', tests);

    if (tests.length === 0) {
        document.getElementById('my-tests-container').innerHTML = '<div class="empty-message"><p>📝 Вы еще не создали ни одного теста. <a href="#" onclick="navigateTo(\'create\'); return false;">Создайте свой первый тест</a></p></div>';
        return;
    }

    document.getElementById('my-tests-container').innerHTML = tests.map(test => {
        const totalPassed = test.results ? test.results.length : 0;
        const avgScore = totalPassed > 0 ? Math.round((test.results.reduce((sum, r) => sum + (r.score || 0), 0) / totalPassed) * 100) / 100 : 0;
        
        return `
        <div class="test-card">
            <div class="test-card-header">
                <div class="test-card-title">${test.title}</div>
                <div class="test-card-subject">${test.subject}</div>
            </div>
            <div class="test-card-body">
                <div class="test-card-description">${test.description}</div>
                <div class="test-card-stats">
                    <span>📝 ${test.questions.length} вопросов</span>
                    <span>⭐ ${test.level}</span>
                    <span>👥 ${totalPassed} прошли</span>
                    ${totalPassed > 0 ? `<span>📊 Ср. оценка: ${avgScore}%</span>` : ''}
                </div>
                <div style="background: #f5f7fa; padding: 10px; border-radius: 4px; font-size: 12px; margin-top: 10px;">
                    Статус: ${test.published ? '✅ Опубликован' : '🔒 Черновик'}
                </div>
            </div>
            <div class="test-card-footer">
                ${totalPassed > 0 ? `<button class="btn btn-info btn-small" onclick="viewTestResults('${test.id}')">📊 Результаты (${totalPassed})</button>` : ''}
                <button class="btn btn-secondary btn-small" onclick="togglePublish('${test.id}', ${test.published})">${test.published ? 'Снять' : 'Опубликовать'}</button>
                <button class="btn btn-primary btn-small" onclick="deleteTestItem('${test.id}')">Удалить</button>
            </div>
        </div>
    `}).join('');
}

function togglePublish(testId, isPublished) {
    if (isPublished) {
        testManager.unpublishTest(testId);
    } else {
        testManager.publishTest(testId);
    }
    updateMyTests();
}

function updateHomeStats() {
    const allTests = testManager.getAllTests();
    const publishedTests = testManager.getPublishedTests();
    let totalCompleted = 0;
    
    allTests.forEach(test => {
        totalCompleted += test.results.length;
    });

    const totalUsersElement = document.getElementById('totalUsers');
    const totalTestsElement = document.getElementById('totalTests');
    const totalCompletedElement = document.getElementById('totalCompleted');

    if (totalUsersElement) totalUsersElement.textContent = JSON.parse(localStorage.getItem('platform_users') || '{}').length;
    if (totalTestsElement) totalTestsElement.textContent = publishedTests.length;
    if (totalCompletedElement) totalCompletedElement.textContent = totalCompleted;
}

function deleteTestItem(testId) {
    if (confirm('Вы уверены, что хотите удалить этот тест?')) {
        testManager.deleteTest(testId);
        updateMyTests();
    }
}

// ===== Прохождение теста =====
let currentTestSession = null;

function startTest(testId) {
    if (!auth.isLoggedIn()) {
        alert('Пожалуйста, войдите в систему');
        showLoginModal();
        return;
    }

    const test = testManager.getTestById(testId);
    if (!test) {
        alert('Тест не найден');
        return;
    }

    currentTestSession = {
        testId: testId,
        test: test,
        currentQuestion: 0,
        answers: []
    };

    navigateTo('take-test');
    displayTestQuestion();
}

function displayTestQuestion() {
    const container = document.getElementById('test-question-container');
    const progressContainer = document.getElementById('test-progress-container');

    if (!currentTestSession) return;

    const test = currentTestSession.test;
    const currentQuestion = currentTestSession.test.questions[currentTestSession.currentQuestion];
    const questionNumber = currentTestSession.currentQuestion + 1;
    const totalQuestions = test.questions.length;
    const progress = (questionNumber / totalQuestions) * 100;

    progressContainer.innerHTML = `
        <div class="test-progress">
            <div class="test-progress-header" style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span style="font-weight: 600;">Вопрос ${questionNumber} из ${totalQuestions}</span>
                <span style="color: var(--text-color);">${test.title}</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progress}%"></div>
            </div>
        </div>
    `;

    container.innerHTML = `
        <div class="test-question">
            <h3 style="margin-bottom: 25px; color: var(--dark-color); font-size: 20px;">${currentQuestion.text}</h3>
            <div id="answers-container" style="display: flex; flex-direction: column; gap: 15px;">
                ${currentQuestion.answers.map((answer, index) => `
                    <label style="display: flex; align-items: center; padding: 15px; border: 2px solid var(--border-color); border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" 
                           onmouseover="this.style.borderColor='var(--primary-color)'" 
                           onmouseout="this.style.borderColor='var(--border-color)'">
                        <input type="radio" name="answer" value="${index}" style="margin-right: 12px; cursor: pointer;">
                        <span>${answer.text}</span>
                    </label>
                `).join('')}
            </div>
            <div style="display: flex; gap: 10px; margin-top: 30px;">
                ${currentTestSession.currentQuestion > 0 ? `
                    <button class="btn btn-secondary" onclick="previousQuestion()">← Назад</button>
                ` : ''}
                ${currentTestSession.currentQuestion < totalQuestions - 1 ? `
                    <button class="btn btn-primary" style="margin-left: auto;" onclick="nextQuestion()">Далее →</button>
                ` : `
                    <button class="btn btn-primary" style="margin-left: auto;" onclick="finishTest()">Завершить тест</button>
                `}
                <button class="btn btn-secondary" onclick="exitTest()">Выход</button>
            </div>
        </div>
    `;
}

function nextQuestion() {
    const selectedAnswer = document.querySelector('input[name="answer"]:checked');
    if (!selectedAnswer) {
        alert('Пожалуйста, выберите ответ');
        return;
    }

    currentTestSession.answers.push(parseInt(selectedAnswer.value));
    currentTestSession.currentQuestion++;

    if (currentTestSession.currentQuestion < currentTestSession.test.questions.length) {
        displayTestQuestion();
    }
}

function previousQuestion() {
    if (currentTestSession.currentQuestion > 0) {
        currentTestSession.currentQuestion--;
        currentTestSession.answers.pop();
        displayTestQuestion();
    }
}

function finishTest() {
    const selectedAnswer = document.querySelector('input[name="answer"]:checked');
    if (!selectedAnswer) {
        alert('Пожалуйста, выберите ответ');
        return;
    }

    currentTestSession.answers.push(parseInt(selectedAnswer.value));

    // Подсчет баллов
    let correctAnswers = 0;
    currentTestSession.test.questions.forEach((question, index) => {
        const userAnswerIndex = currentTestSession.answers[index];
        if (question.answers[userAnswerIndex] && question.answers[userAnswerIndex].correct) {
            correctAnswers++;
        }
    });

    const totalQuestions = currentTestSession.test.questions.length;
    const score = Math.round((correctAnswers / totalQuestions) * 100);

    // Сохранение результата
    testManager.saveTestResult(currentTestSession.testId, currentTestSession.answers, score);

    // Отображение результатов
    displayResults(correctAnswers, totalQuestions, score);
}

function exitTest() {
    if (confirm('Вы уверены? Результаты тестирования не будут сохранены.')) {
        currentTestSession = null;
        navigateTo('catalog');
    }
}

function displayResults(correctAnswers, totalQuestions, score) {
    const test = currentTestSession.test;
    let feedback = '';

    if (score >= 80) {
        feedback = '🎉 Отличный результат! Вы отлично знаете этот предмет.';
    } else if (score >= 60) {
        feedback = '✨ Хороший результат! Еще немного практики - и будет отлично.';
    } else if (score >= 40) {
        feedback = '💪 Неплохо, но нужна еще практика. Попробуйте еще раз.';
    } else {
        feedback = '📚 Рекомендуем повторить материал и попробовать снова.';
    }

    navigateTo('results');

    // Генерируем HTML подробного разбора ответов
    let questionsHTML = '';
    test.questions.forEach((question, qIndex) => {
        const userAnswerIndex = currentTestSession.answers[qIndex];
        const userAnswer = question.answers[userAnswerIndex];
        const correctAnswerIndex = question.answers.findIndex(a => a.correct);
        const isCorrect = userAnswer && userAnswer.correct;

        questionsHTML += `
            <div class="result-question-card ${isCorrect ? 'result-correct' : 'result-incorrect'}">
                <div class="result-question-header">
                    <h3>Вопрос ${qIndex + 1}: ${question.text}</h3>
                    <span class="result-status">${isCorrect ? '✅ Верно' : '❌ Неверно'}</span>
                </div>
                <div class="result-answers-list">
                    ${question.answers.map((answer, aIndex) => {
                        let answerClass = 'result-answer-item';
                        if (aIndex === userAnswerIndex && aIndex === correctAnswerIndex) {
                            answerClass += ' result-correct-answer';
                        } else if (aIndex === userAnswerIndex && aIndex !== correctAnswerIndex) {
                            answerClass += ' result-wrong-answer';
                        } else if (aIndex === correctAnswerIndex) {
                            answerClass += ' result-correct-answer';
                        }
                        
                        let badge = '';
                        if (aIndex === userAnswerIndex && aIndex === correctAnswerIndex) {
                            badge = '<span class="result-badge">Ваш ответ ✓</span>';
                        } else if (aIndex === userAnswerIndex && aIndex !== correctAnswerIndex) {
                            badge = '<span class="result-badge">Ваш ответ ✗</span>';
                        } else if (aIndex === correctAnswerIndex) {
                            badge = '<span class="result-badge">Правильный ответ</span>';
                        }
                        
                        return `
                            <div class="${answerClass}">
                                <div class="answer-text">${answer.text}</div>
                                ${badge}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    });

    const resultsContainer = document.getElementById('results-container');
    resultsContainer.innerHTML = `
        <div class="results-container">
            <h1 style="color: var(--dark-color); margin-bottom: 30px;">Результаты тестирования</h1>
            
            <div style="background: linear-gradient(135deg, rgba(88, 101, 242, 0.1), rgba(245, 158, 11, 0.1)); padding: 40px; border-radius: 12px; margin-bottom: 30px;">
                <p style="font-size: 18px; margin-bottom: 20px; color: var(--dark-color); font-weight: 600;">${test.title}</p>
                <div class="results-score">${score}%</div>
                <p style="font-size: 16px; color: var(--text-color); margin-bottom: 5px;">Правильный ответов: <strong style="color: var(--primary-color);">${correctAnswers} из ${totalQuestions}</strong></p>
                <p style="font-size: 14px; color: var(--text-color);">Процент правильных ответов: <strong>${score}%</strong></p>
            </div>
            
            <div class="results-feedback" style="background: white; padding: 25px; border-radius: 12px; border-left: 4px solid var(--primary-color); margin-bottom: 40px;">
                ${feedback}
            </div>

            <h2 style="color: var(--dark-color); margin-bottom: 25px;">Разбор ответов</h2>
            <div class="results-questions-list">
                ${questionsHTML}
            </div>

            <div class="results-actions">
                <button class="btn btn-secondary" onclick="navigateTo('catalog')">Вернуться в каталог</button>
                <button class="btn btn-primary" onclick="startTest('${currentTestSession.testId}')">Пройти еще раз</button>
            </div>
        </div>
    `;
}

// ===== Инициализация при загрузке =====
document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    updateHomeStats();
    
    // Логотип ведет на главную
    const logoBtn = document.querySelector('.logo');
    if (logoBtn) {
        logoBtn.style.cursor = 'pointer';
        logoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('home');
        });
    }

    // Обработчики для кнопок навигации
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const page = link.dataset.page || link.getAttribute('href').replace('#', '');
            console.log(`Nav link clicked, navigating to: ${page}`);
            if (page && page !== '#') {
                navigateTo(page);
            }
        });
    });

    // Инициализация страниц
    
    // Форма входа
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            if (auth.login(email, password)) {
                document.getElementById('loginModal').style.display = 'none';
                alert('✅ Вы успешно вошли!');
                updateNavigation();
                navigateTo('home');
            } else {
                alert('❌ Неверный email или пароль');
            }
        };
    }

    // Форма регистрации
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('register-name').value;
            const school = document.getElementById('register-school').value;
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;
            const confirmPassword = document.getElementById('register-confirm-password').value;
            
            if (password !== confirmPassword) {
                alert('❌ Пароли не совпадают');
                return;
            }
            
            if (auth.register(name, school, email, password)) {
                document.getElementById('registerModal').style.display = 'none';
                updateNavigation();
                navigateTo('home');
                alert('✅ Регистрация успешна!');
            } else {
                alert('❌ Этот email уже зарегистрирован');
            }
        };
    }
    
    // Закрытие модальных окон по клику на фон
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    const observerConfig = {
        attributes: true,
        attributeFilter: ['class']
    };

    const pageObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.target.classList.contains('active')) {
                const pageId = mutation.target.id;
                
                if (pageId === 'create-page') {
                    initCreatePage();
                } else if (pageId === 'ai-create-page') {
                    initAiCreatePage();
                } else if (pageId === 'catalog-page') {
                    initCatalogPage();
                } else if (pageId === 'my-tests-page') {
                    initMyTestsPage();
                } else if (pageId === 'home-page') {
                    updateHomeStats();
                }
            }
        });
    });

    document.querySelectorAll('.page').forEach(page => {
        pageObserver.observe(page, observerConfig);
    });

    // Показать главную страницу по умолчанию
    navigateTo('home');
});

// ===== Экспорт для onclick обработчиков =====
window.navigateTo = navigateTo;
window.showLoginModal = showLoginModal;
window.showRegisterModal = showRegisterModal;
window.handleLogin = handleLogin;
window.handleSignup = handleSignup;
window.logout = logout;
window.startTest = startTest;
window.nextQuestion = nextQuestion;
window.previousQuestion = previousQuestion;
window.finishTest = finishTest;
window.exitTest = exitTest;
window.togglePublish = togglePublish;
window.deleteTestItem = deleteTestItem;
window.addAnswer = addAnswer;
window.updateHomeStats = updateHomeStats;
window.initAiCreatePage = initAiCreatePage;
