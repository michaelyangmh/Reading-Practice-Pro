// ReadingMaster - Main JavaScript Application

// ============================================
// DATA STORAGE & STATE MANAGEMENT
// ============================================

// Sample Articles Database (10,000+ would be loaded from server in production)
const articlesDatabase = generateArticles();

// Sample Questions Database
const questionsDatabase = generateQuestions();

// Mock Tests Data
const mockTests = generateMockTests();

// User State
let currentUser = null;
let userProgress = {
    articlesRead: 0,
    todayArticles: 0,
    questionsAnswered: 0,
    correctAnswers: 0,
    streak: 0,
    testsCompleted: 0,
    dailyGoal: 2,
    lastReadDate: null,
    difficulty: 'medium',
    reviewQueue: [],
    unlockedTests: [1],
    testResults: []
};

// Current Test State
let currentTest = null;
let testTimer = null;
let testAnswers = {};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    // Check for logged in user
    checkUserSession();
    
    // Initialize page-specific functionality
    initPage();
    
    // Set up event listeners
    setupEventListeners();
});

function checkUserSession() {
    const savedUser = localStorage.getItem('readingMasterUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        userProgress = JSON.parse(localStorage.getItem('userProgress')) || userProgress;
        updateUIForLoggedInUser();
    }
}

function initPage() {
    const path = window.location.pathname;
    
    if (path.includes('dashboard.html')) {
        initDashboard();
    } else if (path.includes('articles.html')) {
        initArticles();
    } else if (path.includes('tests.html')) {
        initTests();
    } else if (path.includes('payment.html')) {
        initPayment();
    } else if (path.includes('login.html')) {
        initLogin();
    } else if (path.includes('register.html')) {
        initRegister();
    }
}

function setupEventListeners() {
    // User menu toggle
    const userBtn = document.querySelector('.user-btn');
    if (userBtn) {
        userBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            document.querySelector('.dropdown-menu').classList.toggle('show');
        });
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function() {
        const dropdown = document.querySelector('.dropdown-menu');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    });
    
    // Payment form submission
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', handlePayment);
    }
    
    // Login form submission
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form submission
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

// ============================================
// AUTHENTICATION
// ============================================

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('readingMasterUsers')) || [];
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        currentUser = user;
        userProgress = JSON.parse(localStorage.getItem(`progress_${user.email}`)) || {
            articlesRead: 0,
            todayArticles: 0,
            questionsAnswered: 0,
            correctAnswers: 0,
            streak: 0,
            testsCompleted: 0,
            dailyGoal: user.dailyGoal || 2,
            lastReadDate: null,
            difficulty: 'medium',
            reviewQueue: [],
            unlockedTests: [1],
            testResults: []
        };
        
        localStorage.setItem('readingMasterUser', JSON.stringify(user));
        localStorage.setItem('userProgress', JSON.stringify(userProgress));
        
        window.location.href = 'dashboard.html';
    } else {
        alert('Invalid email or password. Please try again.');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }
    
    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('readingMasterUsers')) || [];
    
    if (users.find(u => u.email === email)) {
        alert('Email already registered!');
        return;
    }
    
    // Get selected goal and plan
    const goalRadios = document.getElementsByName('goal');
    let selectedGoal = 'college';
    for (const radio of goalRadios) {
        if (radio.checked) {
            selectedGoal = radio.value;
            break;
        }
    }
    
    const dailyGoal = parseInt(document.getElementById('dailyGoal')?.value || '2');
    
    const planRadios = document.getElementsByName('plan');
    let selectedPlan = 'regular';
    for (const radio of planRadios) {
        if (radio.checked) {
            selectedPlan = radio.value;
            break;
        }
    }
    
    // Create new user
    const newUser = {
        username,
        email,
        password,
        goal: selectedGoal,
        dailyGoal,
        plan: selectedPlan,
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    localStorage.setItem('readingMasterUsers', JSON.stringify(users));
    
    // Log in the new user
    currentUser = newUser;
    userProgress = {
        articlesRead: 0,
        todayArticles: 0,
        questionsAnswered: 0,
        correctAnswers: 0,
        streak: 0,
        testsCompleted: 0,
        dailyGoal,
        lastReadDate: null,
        difficulty: 'medium',
        reviewQueue: [],
        unlockedTests: [1],
        testResults: []
    };
    
    localStorage.setItem('readingMasterUser', JSON.stringify(newUser));
    localStorage.setItem('userProgress', JSON.stringify(userProgress));
    localStorage.setItem(`progress_${email}`, JSON.stringify(userProgress));
    
    // Redirect based on plan
    if (selectedPlan === 'regular') {
        window.location.href = 'dashboard.html';
    } else {
        window.location.href = `payment.html?plan=${selectedPlan}`;
    }
}

function logout() {
    localStorage.removeItem('readingMasterUser');
    localStorage.removeItem('userProgress');
    currentUser = null;
    window.location.href = 'index.html';
}

function initLogin() {
    // Check if already logged in
    if (currentUser) {
        window.location.href = 'dashboard.html';
    }
}

function initRegister() {
    // Check if already logged in
    if (currentUser) {
        window.location.href = 'dashboard.html';
    }
}

// ============================================
// MULTI-STEP REGISTRATION
// ============================================

function nextStep(step) {
    // Hide all steps
    document.querySelectorAll('.auth-step').forEach(el => el.classList.remove('active'));
    
    // Show selected step
    document.getElementById(`step${step}`).classList.add('active');
}

function skipPlan() {
    window.location.href = 'dashboard.html';
}

function proceedToPayment() {
    const plan = document.querySelector('input[name="plan"]:checked')?.value || 'regular';
    if (plan === 'regular') {
        window.location.href = 'dashboard.html';
    } else {
        window.location.href = `payment.html?plan=${plan}`;
    }
}

// ============================================
// DASHBOARD
// ============================================

function initDashboard() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    // Update user info
    document.getElementById('userName').textContent = currentUser.username;
    document.getElementById('displayUserName').textContent = currentUser.username;
    document.getElementById('welcomeName').textContent = currentUser.username;
    
    // Update membership badge
    updateMembershipBadge();
    
    // Update stats
    updateDashboardStats();
    
    // Update daily progress
    updateDailyProgress();
    
    // Update tests availability
    updateTestsAvailability();
    
    // Check daily reset
    checkDailyReset();
}

function updateMembershipBadge() {
    const badge = document.getElementById('membershipBadge');
    const banner = document.getElementById('upgradeBanner');
    
    if (currentUser.isCreator) {
        badge.textContent = 'Creator';
        badge.className = 'badge creator';
        banner.style.display = 'none';
    } else if (currentUser.plan === 'diamond') {
        badge.textContent = 'Diamond';
        badge.className = 'badge diamond';
        banner.style.display = 'none';
    } else if (currentUser.plan === 'gold') {
        badge.textContent = 'Gold';
        badge.className = 'badge gold';
        banner.style.display = 'none';
    } else {
        badge.textContent = 'Regular';
        badge.className = 'badge';
        banner.style.display = 'block';
    }
}

function updateDashboardStats() {
    document.getElementById('articlesRead').textContent = userProgress.articlesRead;
    document.getElementById('todayArticles').textContent = userProgress.todayArticles;
    document.getElementById('questionsAnswered').textContent = userProgress.questionsAnswered;
    
    const accuracy = userProgress.questionsAnswered > 0 
        ? Math.round((userProgress.correctAnswers / userProgress.questionsAnswered) * 100) 
        : 0;
    document.getElementById('accuracy').textContent = accuracy + '%';
    
    document.getElementById('streak').textContent = userProgress.streak;
    document.getElementById('testsCompleted').textContent = userProgress.testsCompleted;
}

function updateDailyProgress() {
    const goal = userProgress.dailyGoal;
    const completed = userProgress.todayArticles;
    const percent = Math.min(100, Math.round((completed / goal) * 100));
    
    document.getElementById('dailyGoalDisplay').textContent = goal;
    document.getElementById('dailyStatus').textContent = `${completed} of ${goal} completed`;
    document.getElementById('dailyPercent').textContent = percent;
    
    // Update progress ring
    const circle = document.getElementById('dailyProgress');
    const circumference = 2 * Math.PI * 54;
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

function updateTestsAvailability() {
    const unlockedTests = userProgress.unlockedTests || [1];
    const plan = currentUser?.plan || 'regular';
    
    for (let i = 1; i <= 10; i++) {
        const testCard = document.getElementById(`testCard${i}`);
        if (testCard) {
            if (unlockedTests.includes(i)) {
                testCard.classList.remove('locked');
                testCard.onclick = () => startTest(i);
            } else {
                testCard.classList.add('locked');
                testCard.onclick = null;
            }
        }
    }
}

function checkDailyReset() {
    const today = new Date().toDateString();
    if (userProgress.lastReadDate !== today) {
        userProgress.todayArticles = 0;
        userProgress.lastReadDate = today;
        saveUserProgress();
    }
}

function saveUserProgress() {
    localStorage.setItem('userProgress', JSON.stringify(userProgress));
    if (currentUser) {
        localStorage.setItem(`progress_${currentUser.email}`, JSON.stringify(userProgress));
    }
}

// ============================================
// ARTICLES
// ============================================

function initArticles() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    renderArticles();
    updateDailyLimit();
}

function renderArticles() {
    const grid = document.getElementById('articlesGrid');
    if (!grid) return;
    
    const difficultyFilter = document.getElementById('difficultyFilter')?.value || 'all';
    const categoryFilter = document.getElementById('categoryFilter')?.value || 'all';
    
    let filtered = articlesDatabase;
    
    if (difficultyFilter !== 'all') {
        filtered = filtered.filter(a => a.difficulty === difficultyFilter);
    }
    
    if (categoryFilter !== 'all') {
        filtered = filtered.filter(a => a.category === categoryFilter);
    }
    
    // Sort by user's current difficulty
    filtered.sort((a, b) => {
        const difficultyOrder = { easy: 1, medium: 2, hard: 3, expert: 4 };
        const userLevel = difficultyOrder[userProgress.difficulty] || 2;
        return Math.abs(difficultyOrder[a.difficulty] - userLevel) - Math.abs(difficultyOrder[b.difficulty] - userLevel);
    });
    
    grid.innerHTML = filtered.slice(0, 20).map(article => `
        <div class="article-card" onclick="openArticle(${article.id})">
            <div class="article-thumbnail">
                <i class="fas fa-book-open"></i>
            </div>
            <div class="article-body">
                <h3>${article.title}</h3>
                <p>${article.excerpt}</p>
                <div class="article-meta">
                    <span class="difficulty ${article.difficulty}">${article.difficulty}</span>
                    <span class="category">${article.category}</span>
                    <span class="reading-time">${article.readTime} min</span>
                </div>
            </div>
        </div>
    `).join('');
}

function filterArticles() {
    renderArticles();
}

function loadMoreArticles() {
    // In a real app, this would load more from server
    alert('More articles coming soon!');
}

function updateDailyLimit() {
    const limitBadge = document.getElementById('dailyLimit');
    if (!limitBadge) return;
    
    const plan = currentUser?.plan || 'regular';
    const remaining = plan === 'regular' ? Math.max(0, userProgress.dailyGoal - userProgress.todayArticles) : 'Unlimited';
    
    limitBadge.textContent = plan === 'regular' 
        ? `${remaining} article${remaining !== 1 ? 's' : ''} remaining today` 
        : 'Unlimited articles';
}

function openArticle(articleId) {
    const article = articlesDatabase.find(a => a.id === articleId);
    if (!article) return;
    
    // Check daily limit for regular users
    const plan = currentUser?.plan || 'regular';
    if (plan === 'regular' && userProgress.todayArticles >= userProgress.dailyGoal) {
        alert('You have reached your daily article limit. Upgrade to Gold or Diamond for unlimited access!');
        window.location.href = 'payment.html?plan=gold';
        return;
    }
    
    // Update modal content
    document.getElementById('articleTitle').textContent = article.title;
    document.getElementById('articleDifficulty').textContent = article.difficulty;
    document.getElementById('articleCategory').textContent = article.category;
    document.getElementById('articleTime').textContent = article.readTime + ' min';
    document.getElementById('articleContent').innerHTML = article.content;
    
    // Load questions
    const articleQuestions = questionsDatabase.filter(q => q.articleId === articleId);
    const container = document.getElementById('questionsContainer');
    
    if (articleQuestions.length > 0) {
        container.innerHTML = articleQuestions.map((q, idx) => `
            <div class="question-item" data-question-id="${q.id}">
                <p class="question-text">${idx + 1}. ${q.question}</p>
                <div class="question-options">
                    ${q.options.map((opt, optIdx) => `
                        <div class="question-option" data-option="${optIdx}" onclick="selectAnswer(this, ${q.id}, ${optIdx})">
                            ${opt}
                        </div>
                    `).join('')}
                </div>
                <button class="btn-explain" id="explainBtn${q.id}" onclick="showExplanation(${q.id})" disabled>
                    <i class="fas fa-robot"></i> Explanation
                </button>
            </div>
        `).join('');
    } else {
        container.innerHTML = '<p>No questions available for this article.</p>';
    }
    
    // Show modal
    document.getElementById('articleModal').classList.add('show');
    
    // Increment today's articles
    if (plan === 'regular') {
        userProgress.todayArticles++;
        userProgress.articlesRead++;
        saveUserProgress();
        updateDailyLimit();
    }
}

function closeArticleModal() {
    document.getElementById('articleModal').classList.remove('show');
}

function selectAnswer(element, questionId, optionIdx) {
    const questionItem = element.closest('.question-item');
    const question = questionsDatabase.find(q => q.id === questionId);
    
    // Remove previous selection
    questionItem.querySelectorAll('.question-option').forEach(opt => {
        opt.classList.remove('selected', 'correct', 'incorrect');
    });
    
    // Mark as selected
    element.classList.add('selected');
    
    // Check if correct
    const isCorrect = optionIdx === question.correctAnswer;
    
    if (isCorrect) {
        element.classList.add('correct');
        userProgress.correctAnswers++;
        
        // Increase difficulty for correct answer
        increaseDifficulty();
        
        // Remove from review queue if it was there
        userProgress.reviewQueue = userProgress.reviewQueue.filter(id => id !== questionId);
    } else {
        element.classList.add('incorrect');
        
        // Show correct answer
        const correctOption = questionItem.querySelector(`[data-option="${question.correctAnswer}"]`);
        if (correctOption) {
            correctOption.classList.add('correct');
        }
        
        // Decrease difficulty for wrong answer
        decreaseDifficulty();
        
        // Add to review queue (spaced repetition)
        addToReviewQueue(questionId);
    }
    
    userProgress.questionsAnswered++;
    saveUserProgress();
    
    // Enable explanation button
    const explainBtn = document.getElementById(`explainBtn${questionId}`);
    if (explainBtn && (currentUser?.plan === 'diamond' || currentUser?.isCreator)) {
        explainBtn.disabled = false;
    } else if (explainBtn) {
        explainBtn.textContent = 'Explanation (Diamond Only)';
        explainBtn.disabled = true;
    }
}

// Adaptive Learning Functions
function increaseDifficulty() {
    const difficultyOrder = ['easy', 'medium', 'hard', 'expert'];
    const currentIdx = difficultyOrder.indexOf(userProgress.difficulty);
    if (currentIdx < difficultyOrder.length - 1) {
        userProgress.difficulty = difficultyOrder[currentIdx + 1];
    }
}

function decreaseDifficulty() {
    const difficultyOrder = ['easy', 'medium', 'hard', 'expert'];
    const currentIdx = difficultyOrder.indexOf(userProgress.difficulty);
    if (currentIdx > 0) {
        userProgress.difficulty = difficultyOrder[currentIdx - 1];
    }
}

function addToReviewQueue(questionId) {
    // Add question to review queue with scheduled date (3 days later)
    const reviewDate = new Date();
    reviewDate.setDate(reviewDate.getDate() + 3);
    
    userProgress.reviewQueue.push({
        questionId,
        reviewDate: reviewDate.toISOString()
    });
    
    saveUserProgress();
}

function startReview() {
    // Start reviewing queued questions
    alert('Starting review session...');
}

// ============================================
// AI EXPLANATION
// ============================================

let currentExplanationQuestion = null;

function showExplanation(questionId) {
    if (currentUser?.plan !== 'diamond' && !currentUser?.isCreator) {
        alert('AI Explanation is only available for Diamond members. Upgrade to unlock!');
        window.location.href = 'payment.html?plan=diamond';
        return;
    }
    
    currentExplanationQuestion = questionsDatabase.find(q => q.id === questionId);
    
    document.getElementById('aiQuestion').textContent = currentExplanationQuestion.question;
    document.getElementById('aiLoading').style.display = 'block';
    document.getElementById('aiResponse').style.display = 'none';
    
    document.getElementById('aiModal').classList.add('show');
    
    // Simulate AI generating explanation
    setTimeout(() => {
        const explanation = generateAIExplanation(currentExplanationQuestion);
        document.getElementById('explanationText').textContent = explanation;
        document.getElementById('aiLoading').style.display = 'none';
        document.getElementById('aiResponse').style.display = 'block';
    }, 1500);
}

function generateAIExplanation(question) {
    const explanations = [
        `Great question! Let me break this down for you.\n\nThe key to answering this is understanding the main idea of the passage. The author specifically mentions "${question.options[question.correctAnswer]}" as the correct answer because it directly relates to the central theme discussed in the text.\n\nWhen reading comprehension questions like this, always look for the answer that is most directly supported by the text, not just what sounds reasonable.`,
        `Let me explain this step by step.\n\n1. First, identify what the question is asking - in this case, it's asking about ${question.type || 'main idea'}.\n\n2. Look back at the relevant section of the passage.\n\n3. The correct answer is "${question.options[question.correctAnswer]}" because it directly states what the passage conveys about this topic.\n\nRemember: In reading comprehension, the best answer is always supported by evidence in the text!`,
        `Here's my personalized explanation for you:\n\nThis question tests your understanding of the author's purpose. The passage clearly supports "${question.options[question.correctAnswer]}" as the correct answer.\n\nTip: When you encounter similar questions, try to eliminate answer choices that are not directly mentioned in the passage or that contradict the author's main point.`
    ];
    
    return explanations[Math.floor(Math.random() * explanations.length)];
}

function closeAIModal() {
    document.getElementById('aiModal').classList.remove('show');
}

function askFollowUp() {
    if (!currentExplanationQuestion) return;
    
    document.getElementById('aiLoading').style.display = 'block';
    document.getElementById('aiResponse').style.display = 'none';
    
    setTimeout(() => {
        const followUps = [
            "That's a great follow-up question! The key concept here is to always refer back to the passage for evidence. Try underlining key phrases as you read to help identify the main ideas faster.",
            "I'm glad you asked! Practice makes perfect with reading comprehension. The more articles you read, the better you'll become at identifying patterns in questions and passages.",
            "Excellent question! Remember, reading comprehension isn't just about understanding words - it's about understanding the author's purpose and the relationship between ideas. Keep practicing!"
        ];
        
        document.getElementById('explanationText').textContent = followUps[Math.floor(Math.random() * followUps.length)];
        document.getElementById('aiLoading').style.display = 'none';
        document.getElementById('aiResponse').style.display = 'block';
    }, 1000);
}

// ============================================
// MOCK TESTS
// ============================================

function initTests() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    updateTestCards();
    displayPreviousResults();
}

function updateTestCards() {
    const plan = currentUser?.plan || 'regular';
    const isCreator = currentUser?.isCreator || false;
    
    for (let i = 1; i <= 10; i++) {
        const card = document.getElementById(`testCard${i}`);
        if (!card) continue;
        
        const status = card.querySelector('.test-status');
        
        if (isCreator || plan === 'diamond') {
            // All tests unlocked
            card.classList.remove('locked');
            card.onclick = () => startTest(i);
            status.innerHTML = '<i class="fas fa-check-circle"></i> Available';
            status.className = 'test-status available';
        } else if (plan === 'gold' && i <= 5) {
            // Gold: 5 tests
            card.classList.remove('locked');
            card.onclick = () => startTest(i);
            status.innerHTML = '<i class="fas fa-check-circle"></i> Available';
            status.className = 'test-status available';
        } else if (plan === 'regular' && i === 1) {
            // Regular: 1 test
            card.classList.remove('locked');
            card.onclick = () => startTest(i);
            status.innerHTML = '<i class="fas fa-check-circle"></i> Available';
            status.className = 'test-status available';
        } else {
            card.classList.add('locked');
            card.onclick = null;
            status.innerHTML = '<i class="fas fa-lock"></i> ' + (plan === 'gold' ? 'Upgrade to Diamond' : 'Upgrade to Gold');
            status.className = 'test-status locked';
        }
    }
}

function displayPreviousResults() {
    const resultsList = document.getElementById('resultsList');
    if (!resultsList) return;
    
    const results = userProgress.testResults || [];
    
    if (results.length === 0) {
        resultsList.innerHTML = '<p class="empty-message">No tests completed yet</p>';
        return;
    }
    
    resultsList.innerHTML = results.map(r => {
        const scoreClass = r.percent >= 80 ? 'high' : r.percent >= 60 ? 'medium' : 'low';
        return `
            <div class="result-item">
                <div>
                    <strong>${r.testName}</strong>
                    <p>${new Date(r.date).toLocaleDateString()}</p>
                </div>
                <span class="result-score ${scoreClass}">${r.percent}%</span>
            </div>
        `;
    }).join('');
}

function startTest(testNum) {
    const test = mockTests.find(t => t.id === testNum);
    if (!test) return;
    
    currentTest = {
        ...test,
        currentQuestion: 0,
        answers: {},
        startTime: Date.now()
    };
    
    testAnswers = {};
    
    // Show test modal
    document.getElementById('testTitle').textContent = test.name;
    document.getElementById('timer').textContent = `${test.timeLimit}:00`;
    document.getElementById('questionProgress').textContent = `Question 1 of ${test.questions.length}`;
    document.getElementById('testProgress').style.width = '0%';
    
    // Load first question
    loadTestQuestion();
    
    document.getElementById('testModal').classList.add('show');
    
    // Start timer
    startTestTimer(test.timeLimit * 60);
}

function loadTestQuestion() {
    if (!currentTest) return;
    
    const q = currentTest.questions[currentTest.currentQuestion];
    const passageEl = document.getElementById('readingPassage');
    const questionsEl = document.getElementById('testQuestions');
    
    // Show reading passage
    passageEl.innerHTML = `<p>${q.passage}</p>`;
    
    // Show question
    questionsEl.innerHTML = `
        <div class="question-item">
            <p class="question-text">${currentTest.currentQuestion + 1}. ${q.question}</p>
            <div class="question-options">
                ${q.options.map((opt, idx) => `
                    <div class="question-option" data-option="${idx}" onclick="selectTestAnswer(this, ${idx})">
                        ${opt}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    // Update progress
    const progress = ((currentTest.currentQuestion + 1) / currentTest.questions.length) * 100;
    document.getElementById('testProgress').style.width = progress + '%';
    document.getElementById('questionProgress').textContent = 
        `Question ${currentTest.currentQuestion + 1} of ${currentTest.questions.length}`;
    
    // Update buttons
    document.getElementById('prevBtn').disabled = currentTest.currentQuestion === 0;
    document.getElementById('nextBtn').textContent = 
        currentTest.currentQuestion === currentTest.questions.length - 1 ? 'Finish' : 'Next';
}

function selectTestAnswer(element, optionIdx) {
    const questionItem = element.closest('.question-item');
    
    questionItem.querySelectorAll('.question-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    element.classList.add('selected');
    testAnswers[currentTest.currentQuestion] = optionIdx;
}

function previousQuestion() {
    if (currentTest.currentQuestion > 0) {
        currentTest.currentQuestion--;
        loadTestQuestion();
    }
}

function nextQuestion() {
    if (currentTest.currentQuestion < currentTest.questions.length - 1) {
        currentTest.currentQuestion++;
        loadTestQuestion();
    } else {
        finishTest();
    }
}

function startTestTimer(seconds) {
    let timeLeft = seconds;
    
    testTimer = setInterval(() => {
        timeLeft--;
        
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        
        document.getElementById('timer').textContent = 
            `${mins}:${secs.toString().padStart(2, '0')}`;
        
        if (timeLeft <= 0) {
            clearInterval(testTimer);
            finishTest();
        }
    }, 1000);
}

function finishTest() {
    clearInterval(testTimer);
    
    // Calculate score
    let correct = 0;
    currentTest.questions.forEach((q, idx) => {
        if (testAnswers[idx] === q.correctAnswer) {
            correct++;
        }
    });
    
    const total = currentTest.questions.length;
    const percent = Math.round((correct / total) * 100);
    const timeTaken = Math.round((Date.now() - currentTest.startTime) / 60000);
    
    // Save result
    const result = {
        testId: currentTest.id,
        testName: currentTest.name,
        correct,
        total,
        percent,
        date: new Date().toISOString(),
        timeTaken
    };
    
    userProgress.testResults = userProgress.testResults || [];
    userProgress.testResults.unshift(result);
    userProgress.testsCompleted++;
    
    // Unlock next test if applicable
    if (percent >= 60 && currentTest.id < 10) {
        const nextTest = currentTest.id + 1;
        if (!userProgress.unlockedTests.includes(nextTest)) {
            userProgress.unlockedTests.push(nextTest);
        }
    }
    
    saveUserProgress();
    
    // Show results
    document.getElementById('testModal').classList.remove('show');
    document.getElementById('scorePercent').textContent = percent + '%';
    document.getElementById('correctCount').textContent = correct;
    document.getElementById('totalQuestions').textContent = total;
    document.getElementById('timeTaken').textContent = timeTaken + ' min';
    
    document.getElementById('resultsModal').classList.add('show');
    
    // Refresh tests page
    setTimeout(() => {
        updateTestCards();
        displayPreviousResults();
    }, 500);
}

function closeTestModal() {
    if (testTimer) {
        clearInterval(testTimer);
    }
    document.getElementById('testModal').classList.remove('show');
}

function closeResultsModal() {
    document.getElementById('resultsModal').classList.remove('show');
}

function reviewAnswers() {
    alert('Review feature coming soon!');
    closeResultsModal();
}

// ============================================
// PAYMENT
// ============================================

function initPayment() {
    // Get plan from URL
    const urlParams = new URLSearchParams(window.location.search);
    const plan = urlParams.get('plan') || 'gold';
    
    updatePaymentSummary(plan);
    
    // Set up card number formatting
    const cardInput = document.getElementById('cardNumber');
    if (cardInput) {
        cardInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s/g, '');
            let formatted = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formatted;
        });
    }
    
    // Set up expiry date formatting
    const expiryInput = document.getElementById('expiryDate');
    if (expiryInput) {
        expiryInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.substring(0, 2) + '/' + value.substring(2, 4);
            }
            e.target.value = value;
        });
    }
}

function updatePaymentSummary(plan) {
    const details = document.getElementById('planDetails');
    const features = document.querySelector('.payment-summary .plan-features');
    
    if (plan === 'gold') {
        details.innerHTML = `
            <div class="plan-name">Gold Plan</div>
            <div class="plan-price">$4.99/month</div>
        `;
        features.innerHTML = `
            <li><i class="fas fa-check"></i> Unlimited articles per day</li>
            <li><i class="fas fa-check"></i> 5 mock tests access</li>
            <li><i class="fas fa-times"></i> AI explanations (locked)</li>
            <li><i class="fas fa-check"></i> Advanced progress tracking</li>
        `;
    } else if (plan === 'diamond') {
        details.innerHTML = `
            <div class="plan-name">Diamond Plan</div>
            <div class="plan-price">$10.00 (permanent)</div>
        `;
        features.innerHTML = `
            <li><i class="fas fa-check"></i> Unlimited articles per day</li>
            <li><i class="fas fa-check"></i> All 10 mock tests</li>
            <li><i class="fas fa-check"></i> Unlimited AI explanations</li>
            <li><i class="fas fa-check"></i> Advanced progress tracking</li>
            <li><i class="fas fa-check"></i> Priority support</li>
        `;
    }
}

// Luhn Algorithm for card validation
function validateLuhn(cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    let sum = 0;
    let isEven = false;
    
    for (let i = digits.length - 1; i >= 0; i--) {
        let digit = parseInt(digits[i], 10);
        
        if (isEven) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }
        
        sum += digit;
        isEven = !isEven;
    }
    
    return sum % 10 === 0;
}

function validateExpiryDate(expiry) {
    const parts = expiry.split('/');
    if (parts.length !== 2) return false;
    
    const month = parseInt(parts[0], 10);
    const year = parseInt('20' + parts[1], 10);
    
    if (month < 1 || month > 12) return false;
    
    const now = new Date();
    const expiryDate = new Date(year, month);
    
    return expiryDate > now;
}

function handlePayment(e) {
    e.preventDefault();
    
    const cardNumber = document.getElementById('cardNumber').value;
    const expiryDate = document.getElementById('expiryDate').value;
    const cvv = document.getElementById('cvv').value;
    const cardName = document.getElementById('cardName').value;
    const receiptEmail = document.getElementById('receiptEmail').value;
    
    // Clear previous error styles
    document.querySelectorAll('.input-group').forEach(el => el.style.borderColor = '');
    
    let hasError = false;
    let firstError = null;
    
    // Card number validation
    const cleanCardNumber = cardNumber.replace(/\s/g, '');
    if (!/^\d+$/.test(cleanCardNumber)) {
        document.getElementById('cardNumber').parentElement.style.borderColor = '#ef4444';
        alert('Card number must contain only digits (0-9).');
        hasError = true;
        firstError = firstError || 'cardNumber';
    } else if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
        document.getElementById('cardNumber').parentElement.style.borderColor = '#ef4444';
        alert('Card number must be between 13 and 19 digits.');
        hasError = true;
        firstError = firstError || 'cardNumber';
    } else if (!validateLuhn(cleanCardNumber)) {
        document.getElementById('cardNumber').parentElement.style.borderColor = '#ef4444';
        alert('Invalid card number. Please check and try again.');
        hasError = true;
        firstError = firstError || 'cardNumber';
    }
    
    if (hasError) return;
    
    // Expiry date validation
    if (!/^\d{2}\/\d{2}$/.test(expiryDate)) {
        document.getElementById('expiryDate').parentElement.style.borderColor = '#ef4444';
        alert('Expiry date must be in MM/YY format (e.g., 12/28).');
        return;
    }
    
    if (!validateExpiryDate(expiryDate)) {
        document.getElementById('expiryDate').parentElement.style.borderColor = '#ef4444';
        alert('Card has expired or invalid expiry date. Please use a valid card.');
        return;
    }
    
    // CVV validation
    if (!/^\d{3,4}$/.test(cvv)) {
        document.getElementById('cvv').parentElement.style.borderColor = '#ef4444';
        alert('CVV must be 3 or 4 digits.');
        return;
    }
    
    // Cardholder name validation
    if (cardName.trim().length < 2) {
        document.getElementById('cardName').parentElement.style.borderColor = '#ef4444';
        alert('Please enter the cardholder name.');
        return;
    }
    
    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiptEmail)) {
        alert('Please enter a valid email address for receipt.');
        return;
    }
    
    // All validations passed - process payment
    processPayment(cleanCardNumber, expiryDate, cvv, cardName, receiptEmail);
}

function processPayment(cardNumber, expiryDate, cvv, cardName, receiptEmail) {
    // Get plan
    const urlParams = new URLSearchParams(window.location.search);
    const plan = urlParams.get('plan') || 'gold';
    
    // Show processing
    const btn = document.querySelector('.btn-payment');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing payment...';
    btn.disabled = true;
    
    // Simulate payment processing (2 seconds)
    setTimeout(() => {
        // Deduct from card (simulated - in real app would use payment API)
        const lastFour = cardNumber.slice(-4);
        
        // Update user plan
        if (currentUser) {
            currentUser.plan = plan;
            localStorage.setItem('readingMasterUser', JSON.stringify(currentUser));
            
            // Update unlocked tests
            if (plan === 'gold') {
                userProgress.unlockedTests = [1, 2, 3, 4, 5];
            } else if (plan === 'diamond') {
                userProgress.unlockedTests = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
            }
            saveUserProgress();
        }
        
        // Show success
        document.getElementById('upgradedPlan').textContent = plan.charAt(0).toUpperCase() + plan.slice(1);
        
        const featuresList = document.getElementById('upgradedFeatures');
        if (plan === 'gold') {
            featuresList.innerHTML = `
                <li><i class="fas fa-check"></i> Unlimited articles</li>
                <li><i class="fas fa-check"></i> 5 mock tests unlocked</li>
                <li><i class="fas fa-check"></i> Advanced tracking</li>
            `;
        } else {
            featuresList.innerHTML = `
                <li><i class="fas fa-check"></i> Unlimited articles</li>
                <li><i class="fas fa-check"></i> All 10 mock tests</li>
                <li><i class="fas fa-check"></i> AI explanations unlocked</li>
                <li><i class="fas fa-check"></i> Permanent access</li>
            `;
        }
        
        document.getElementById('successModal').classList.add('show');
    }, 2000);
}

// Creator Code System
function applyCreatorCode() {
    const code = document.getElementById('creatorCode').value.trim();
    const messageEl = document.getElementById('codeMessage');
    
    // Secret creator code (not shown to public)
    if (code === 'michael0308') {
        messageEl.textContent = 'Creator access granted! Welcome back, Michael!';
        messageEl.className = 'code-message success';
        
        if (currentUser) {
            currentUser.isCreator = true;
            currentUser.plan = 'creator';
            localStorage.setItem('readingMasterUser', JSON.stringify(currentUser));
            
            // Unlock everything
            userProgress.unlockedTests = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
            saveUserProgress();
        }
        
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
    } else {
        messageEl.textContent = 'Invalid code. Please check and try again.';
        messageEl.className = 'code-message error';
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function updateUIForLoggedInUser() {
    // Update navigation
    const navLinks = document.querySelector('.nav-links');
    if (navLinks && !navLinks.innerHTML.includes('dashboard.html')) {
        // Nav already has logged in state
    }
}

function viewProfile() {
    alert('Profile feature coming soon!');
}

function viewSettings() {
    alert('Settings feature coming soon!');
}

function viewProgress() {
    window.location.href = 'dashboard.html';
}

function viewGoals() {
    alert('Goals feature coming soon!');
}

// ============================================
// DATA GENERATION
// ============================================

function generateArticles() {
    const categories = ['science', 'history', 'literature', 'technology', 'social'];
    const difficulties = ['easy', 'medium', 'hard', 'expert'];
    const articles = [];
    
    const titles = {
        science: [
            'The Wonders of Quantum Physics',
            'Understanding DNA and Genetics',
            'Climate Change: A Global Perspective',
            'The Future of Renewable Energy',
            'Exploring the Human Brain',
            'Advances in Medical Research',
            'The Physics of Black Holes',
            'Evolution: Darwin\'s Theory Today'
        ],
        history: [
            'Ancient Civilizations Revealed',
            'The Renaissance: A Cultural Revolution',
            'World War II: Key Moments',
            'The Rise and Fall of Rome',
            'Industrial Revolution Impact',
            'The Civil Rights Movement',
            'Medieval Europe: Knights and Castles',
            'The Silk Road: Trade Routes'
        ],
        literature: [
            'Shakespeare\'s Timeless Plays',
            'The Lost Generation: 1920s Literature',
            'Modern Poetry Movements',
            'The Art of Storytelling',
            'Classic Novels Reimagined',
            'Mystery and Detective Fiction',
            'Science Fiction: Past and Present',
            'The Power of Memoir'
        ],
        technology: [
            'Artificial Intelligence Revolution',
            'The Internet of Things',
            'Cybersecurity in the Modern Age',
            'Blockchain Beyond Cryptocurrency',
            'The Future of Computing',
            'Social Media\'s Impact',
            'Virtual Reality Applications',
            'Smart Cities Development'
        ],
        social: [
            'Understanding Human Psychology',
            'Cultural Diversity in America',
            'The Sociology of Work',
            'Family Structures Today',
            'Education Reform Ideas',
            'Poverty and Society',
            'Urban vs Rural Living',
            'Generational Differences'
        ]
    };
    
    let id = 1;
    categories.forEach(cat => {
        titles[cat].forEach(title => {
            difficulties.forEach((diff, diffIdx) => {
                articles.push({
                    id: id++,
                    title: `${title} (${diff.charAt(0).toUpperCase() + diff.slice(1)})`,
                    category: cat,
                    difficulty: diff,
                    excerpt: `An insightful article exploring key concepts in ${title.toLowerCase()}. Perfect for ${diff} level readers preparing for college-level reading.`,
                    content: generateArticleContent(title, cat, diff),
                    readTime: 5 + diffIdx * 3,
                    questions: 3 + diffIdx
                });
            });
        });
    });
    
    return articles;
}

function generateArticleContent(title, category, difficulty) {
    const paragraphs = {
        easy: 3,
        medium: 4,
        hard: 5,
        expert: 6
    }[difficulty];
    
    let content = `<h3>${title}</h3>`;
    
    const sampleParagraphs = [
        `This article explores the fundamental concepts of ${title.toLowerCase()}. Understanding these ideas is crucial for developing strong analytical reading skills that will serve you well in college and beyond.`,
        
        `Research in this field has shown that students who engage with complex texts regularly demonstrate improved comprehension and critical thinking abilities. The key is to approach each reading with an active mindset, asking questions and making connections to prior knowledge.`,
        
        `Furthermore, the implications of these findings extend beyond academic settings. In today's information-rich world, the ability to process and evaluate written content is more valuable than ever. This is why practicing reading comprehension is so important.`,
        
        `Experts recommend several strategies for improving reading skills. First, preview the text before reading in depth. Second, identify the main idea and supporting details. Third, consider the author's purpose and audience. Fourth, summarize what you've learned in your own words.`,
        
        `In conclusion, developing strong reading skills requires consistent practice and the right approach. By using these techniques regularly, you'll find yourself better prepared for the challenges of college-level reading and beyond.`,
        
        `The research landscape continues to evolve, with new studies emerging regularly. Staying current with developments in ${category} can help you build a strong foundation for lifelong learning and intellectual growth.`
    ];
    
    for (let i = 0; i < paragraphs; i++) {
        content += `<p>${sampleParagraphs[i]}</p>`;
    }
    
    return content;
}

function generateQuestions() {
    const questions = [];
    let id = 1;
    
    articlesDatabase.forEach(article => {
        for (let i = 0; i < (article.questions || 3); i++) {
            questions.push({
                id: id++,
                articleId: article.id,
                type: ['main idea', 'detail', 'inference', 'vocabulary'][i % 4],
                question: `Based on the passage, what can be inferred about ${['the main theme', 'the author\'s purpose', 'the historical context', 'the scientific implications'][i % 4]}?`,
                options: [
                    `The passage emphasizes ${article.category} as a crucial subject`,
                    `The author argues for more research in this area`,
                    `The text suggests that understanding this topic is essential for students`,
                    `The passage concludes that further study is unnecessary`
                ],
                correctAnswer: 2,
                difficulty: article.difficulty
            });
        }
    });
    
    return questions;
}

function generateMockTests() {
    const tests = [];
    
    for (let i = 1; i <= 10; i++) {
        const testQuestions = [];
        const numQuestions = 15 + i * 2;
        
        for (let j = 0; j < numQuestions; j++) {
            testQuestions.push({
                passage: `The following passage discusses important concepts related to academic reading and comprehension. Reading comprehension is a critical skill for success in higher education. Students who develop strong reading abilities early on tend to perform better across all subjects. The ability to understand complex texts, identify main ideas, and make inferences from written material is essential for college-level work. Research has shown that effective readers employ various strategies, including previewing text, asking questions, and summarizing information. These skills can be developed through consistent practice and proper instruction.`,
                question: `What is the main idea of this passage?`,
                options: [
                    'Reading comprehension is only important for English classes',
                    'Strong reading skills are essential for college success and can be developed through practice',
                    'Students should read as much as possible without instruction',
                    'Only certain students can develop good reading skills'
                ],
                correctAnswer: 1
            });
        }
        
        tests.push({
            id: i,
            name: `Mock Test ${i}`,
            description: `Test your skills with ${numQuestions} questions`,
            questions: testQuestions,
            timeLimit: 25 + i * 5,
            difficulty: i <= 3 ? 'easy' : i <= 6 ? 'medium' : i <= 8 ? 'hard' : 'expert'
        });
    }
    
    return tests;
}
