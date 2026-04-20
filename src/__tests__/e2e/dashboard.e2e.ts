import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const TEST_USER = {
  username: `testuser_${Date.now()}`,
  email: `test${Date.now()}@example.com`,
  password: 'Test123!',
};

test.describe('FinanceTrack E2E – полный сценарий', () => {
  test('Регистрация → дашборд → CRUD операций', async ({ page }) => {
    // Создаём тестовый файл, если его нет
    const testImagePath = path.join(process.cwd(), 'test.jpg');
    if (!fs.existsSync(testImagePath)) {
      // Создаём минимальный валидный JPEG (1x1 пиксель) в виде Buffer
      const minimalJpeg = Buffer.from([
        0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
        0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
      ]);
      fs.writeFileSync(testImagePath, minimalJpeg);
    }

    // ========== 4.1. Регистрация, вход, восстановление сессии ==========
    await page.goto('/register');
    await expect(page).toHaveURL(/\/register/);

    await page.fill('input[placeholder="Имя пользователя"]', TEST_USER.username);
    await page.fill('input[placeholder="Email"]', TEST_USER.email);
    await page.fill('input[placeholder="Пароль"]', TEST_USER.password);
    await page.fill('input[placeholder="Подтвердите пароль"]', TEST_USER.password);
    await page.click('button:has-text("Зарегистрироваться")');

    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

    await page.fill('input[placeholder="Имя пользователя"]', TEST_USER.username);
    await page.fill('input[placeholder="Пароль"]', TEST_USER.password);
    await page.click('button:has-text("Войти")');

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
    await expect(page.locator(`text=Привет, ${TEST_USER.username}`)).toBeVisible();

    // Восстановление сессии – перезагрузка страницы
    await page.reload();
    await expect(page.locator(`text=Привет, ${TEST_USER.username}`)).toBeVisible();

    // ========== 4.5. Виджет курсов валют (штатная работа стороннего API) ==========
    await expect(page.locator('h3:has-text("Курсы валют")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('button:has-text("Изменить лимит")')).toBeVisible();

    // Закрываем возможные модалки
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    // ===== 1. Создание категории расходов =====
    const expenseCategoryName = `E2E Расходы ${Date.now()}`;
    await page.locator('h4:has-text("Категории")').scrollIntoViewIfNeeded();
    await page.locator('button.bg-blue-500:has-text("+ Добавить")').click();

    await expect(page.locator('h3:has-text("Создать категорию")')).toBeVisible();

    const modalCategory = page.locator('h3:has-text("Создать категорию")').locator('..');
    await modalCategory.locator('input[placeholder="Название"]').fill(expenseCategoryName);

    const typeSelect = modalCategory.locator('select');
    await typeSelect.waitFor({ state: 'visible' });
    await typeSelect.selectOption('expense');

    await page.click('button:has-text("Создать")', { force: true });
    await page.keyboard.press('Escape');
    await expect(page.locator(`text=${expenseCategoryName}`)).toBeVisible();

    // ===== 2. Создание категории доходов =====
    const incomeCategoryName = `E2E Доходы ${Date.now()}`;
    await page.locator('button.bg-blue-500:has-text("+ Добавить")').click();
    await expect(page.locator('h3:has-text("Создать категорию")')).toBeVisible();

    const modalCategoryIncome = page.locator('h3:has-text("Создать категорию")').locator('..');
    await modalCategoryIncome.locator('input[placeholder="Название"]').fill(incomeCategoryName);
    await modalCategoryIncome.locator('select').selectOption('income');
    await page.click('button:has-text("Создать")', { force: true });
    await page.keyboard.press('Escape');
    await expect(page.locator(`text=${incomeCategoryName}`)).toBeVisible();

    // ===== 3. Добавление расхода =====
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const testDate = yesterday.toISOString().slice(0, 10);
    await page.click('button:has-text("+ Добавить")'); // в блоке расходов
    await expect(page.locator('h2:has-text("Добавить расход")')).toBeVisible({ timeout: 5000 });

    await page.fill('input[type="date"]', testDate);
    await page.fill('input[type="time"]', '12:00');

    const modalExpense = page.locator('h2:has-text("Добавить расход")').locator('..');
    const expenseCategorySelect = modalExpense.locator('select');
    await expenseCategorySelect.waitFor({ state: 'visible' });
    await expenseCategorySelect.selectOption({ label: expenseCategoryName });

    await page.fill('input[type="number"]', '250');

    await modalExpense.locator('xpath=//*[text()="Комментарий"]/following-sibling::input[@type="text"]')
        .fill('E2E тест расход');

    // Загрузка изображения
    await modalExpense.locator('input[type="file"]').setInputFiles(testImagePath);

    await page.click('button:has-text("Готово")');
    await expect(page.locator('text=E2E тест расход')).toBeVisible({ timeout: 10000 });

    // ========== 4.4. Просмотр загруженного файла (фото расхода) ==========
    const photoButton = page.locator('text=E2E тест расход').locator('..').locator('button:has-text("Фото")');
    await photoButton.click();
    // Ждём появления модалки с изображением
    await expect(page.locator('div[role="dialog"] img, .fixed img')).toBeVisible({ timeout: 5000 });
    // Закрываем модалку через кнопку "✕"
    await page.locator('button:has-text("✕")').click();
    // Проверяем, что модалка закрылась
    await expect(page.locator('div[role="dialog"] img, .fixed img')).toBeHidden({ timeout: 2000 });

    // ===== 4. Добавление дохода =====
    await page.locator('button.bg-green-500:has-text("+ Добавить")').click();
    await expect(page.locator('h2:has-text("Добавить доход")')).toBeVisible();

    await page.fill('input[type="date"]', testDate);
    await page.fill('input[type="time"]', '14:00');

    const modalIncome = page.locator('h2:has-text("Добавить доход")').locator('..');
    const incomeCategorySelect = modalIncome.locator('select');
    await incomeCategorySelect.selectOption({ label: incomeCategoryName });

    await page.fill('input[type="number"]', '5000');
    await modalIncome.locator('xpath=//*[text()="Комментарий"]/following-sibling::input[@type="text"]')
        .fill('Зарплата E2E');
    await modalIncome.locator('input[type="file"]').setInputFiles(testImagePath);
    await page.click('button:has-text("Готово")');
    await expect(page.locator('text=Зарплата E2E').first()).toBeVisible();

    // (Опционально) также проверить фото для дохода, но для краткости оставляем только расход

    // ===== 4.3. Фильтрация на странице "Все траты" =====
    await page.click('button:has-text("Все траты")');
    await expect(page).toHaveURL(/\/spending/);
    await expect(page.locator('text=Загрузка...')).toBeHidden({ timeout: 10000 });

    await page.fill('input[placeholder="комментарий..."]', 'E2E тест расход');
    await page.waitForTimeout(600);
    await expect(page.locator('text=E2E тест расход')).toBeVisible({ timeout: 5000 });

    // Выход
    await page.goto('/dashboard');
    await page.click('button:has-text("Выйти")');
    await expect(page).toHaveURL(/\/login/);
  });

  test.afterEach(async ({ request }) => {
    console.log(`Тестовый пользователь ${TEST_USER.username} создан, данные не удалены.`);
  });
});