<?php
declare(strict_types=1);

require_once __DIR__ . '/../database/init.php';
require_once __DIR__ . '/../api/auth.php';
require_once __DIR__ . '/../api/books.php';
require_once __DIR__ . '/../api/borrow.php';

$pdo = getDB();
$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'login') {
        $res = loginUser($pdo, $_POST['email'] ?? '', $_POST['password'] ?? '');
        $message = $res['message'];
    } elseif ($action === 'register') {
        $res = registerUser($pdo, $_POST['fullname'] ?? '', $_POST['email'] ?? '', $_POST['password'] ?? '', 'user');
        $message = $res['message'];
    } elseif ($action === 'logout') {
        logoutUser();
        header('Location: index.php');
        exit;
    } elseif ($action === 'borrow') {
        $targetUser = isset($_POST['target_user_id']) && $_POST['target_user_id'] !== '' ? (int) $_POST['target_user_id'] : null;
        $res = borrowBook($pdo, (int) ($_POST['book_id'] ?? 0), $targetUser);
        $message = $res['message'];
    } elseif ($action === 'return') {
        $res = returnBook($pdo, (int) ($_POST['book_id'] ?? 0));
        $message = $res['message'];
    } elseif ($action === 'add_book') {
        $res = addBook($pdo, $_POST['title'] ?? '', $_POST['author'] ?? '', $_POST['isbn'] ?? '');
        $message = $res['message'];
    }
}

$user = currentUser();
$tab = $_GET['tab'] ?? 'home';
$books = getAllBooks($pdo);
$borrowedBooks = getBorrowedBooks($pdo);
$history = $user ? getBorrowHistory($pdo) : [];
$members = ($user && $user['role'] === 'admin') ? getAllUsers($pdo) : [];
$allUsersForStaff = ($user && in_array($user['role'], ['staff', 'admin'], true))
    ? $pdo->query("SELECT id, fullname, role FROM users ORDER BY id ASC")->fetchAll()
    : [];
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ระบบยืมคืนหนังสือบนมือถือ</title>
  <link rel="stylesheet" href="assets/style.css">
</head>
<body>
<div class="mobile-shell">
  <div class="topbar">
    <h1>ระบบยืมคืนหนังสือ</h1>
    <?php if (!$user): ?>
      <div class="auth-wrapper">
        <div class="auth-box" id="authContainer">
          <div class="auth-hero-panel">
            <h2 id="heroTitle">Welcome Back!</h2>
            <p id="heroDesc">เข้าสู่ระบบเพื่อใช้งานระบบยืมคืนหนังสือ แยกสิทธิ์ User, Staff และ Admin</p>
            <button type="button" class="ghost-btn" id="registerBtn">CREATE ACCOUNT</button>
            <button type="button" class="ghost-btn" id="loginBtn" style="display:none;">SIGN IN</button>
          </div>

          <div class="auth-forms">
            <div class="auth-panel is-visible" id="signInPanel">
              <h3>Sign In</h3>
              <div class="auth-sub">เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน</div>
              <form method="post">
                <input type="hidden" name="action" value="login">
                <input type="email" name="email" placeholder="Email" required>
                <input type="password" name="password" placeholder="Password" required>
                <button type="submit" class="auth-submit">SIGN IN</button>
              </form>
              <div class="demo-hint">
                <strong>บัญชีทดสอบ (รหัสผ่าน: 123456):</strong><br>
                User: <code>user1@example.com</code><br>
                Staff: <code>staff@example.com</code><br>
                Admin: <code>admin@example.com</code>
              </div>
            </div>

            <div class="auth-panel" id="signUpPanel">
              <h3>Create Account</h3>
              <div class="auth-sub">สมัครสมาชิกใหม่สำหรับผู้ใช้งาน (User)</div>
              <form method="post">
                <input type="hidden" name="action" value="register">
                <input type="text" name="fullname" placeholder="Name (ชื่อ-นามสกุล)" required>
                <input type="email" name="email" placeholder="Email" required>
                <input type="password" name="password" placeholder="Password (อย่างน้อย 6 ตัว)" required>
                <button type="submit" class="auth-submit">SIGN UP</button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <script>
        const authContainer = document.getElementById('authContainer');
        const registerBtn = document.getElementById('registerBtn');
        const loginBtn = document.getElementById('loginBtn');
        const signInPanel = document.getElementById('signInPanel');
        const signUpPanel = document.getElementById('signUpPanel');
        const heroTitle = document.getElementById('heroTitle');
        const heroDesc = document.getElementById('heroDesc');

        registerBtn.addEventListener('click', () => {
          authContainer.classList.add('active');
          signInPanel.classList.remove('is-visible');
          signUpPanel.classList.add('is-visible');
          registerBtn.style.display = 'none';
          loginBtn.style.display = 'inline-block';
          heroTitle.textContent = 'Hello, Friend!';
          heroDesc.textContent = 'กรอกข้อมูลเพื่อสมัครสมาชิกและเริ่มยืมคืนหนังสือบนมือถือ';
        });

        loginBtn.addEventListener('click', () => {
          authContainer.classList.remove('active');
          signUpPanel.classList.remove('is-visible');
          signInPanel.classList.add('is-visible');
          loginBtn.style.display = 'none';
          registerBtn.style.display = 'inline-block';
          heroTitle.textContent = 'Welcome Back!';
          heroDesc.textContent = 'เข้าสู่ระบบเพื่อใช้งานระบบยืมคืนหนังสือ แยกสิทธิ์ User, Staff และ Admin';
        });
      </script>
    <?php endif; ?>
  </div>
  <?php if ($user): ?>
  <div class="content">
    <?php if ($message !== ''): ?>
      <div class="alert"><?= htmlspecialchars($message) ?></div>
    <?php endif; ?>

    <?php if (!$user): ?>
      <div class="card">
        <h3>เข้าสู่ระบบ (User / Staff / Admin)</h3>
        <form method="post">
          <input type="hidden" name="action" value="login">
          <input type="email" name="email" placeholder="อีเมล" required>
          <input type="password" name="password" placeholder="รหัสผ่าน" required>
          <button type="submit">เข้าสู่ระบบ</button>
        </form>
        <p style="font-size:12px;color:#64748b;margin:8px 0 0;">
          ตัวอย่าง: user1@example.com / staff@example.com / admin@example.com (รหัส 123456)
        </p>
      </div>

      <div class="card">
        <h3>สมัครสมาชิกใหม่ (User)</h3>
        <form method="post">
          <input type="hidden" name="action" value="register">
          <input type="text" name="fullname" placeholder="ชื่อ-นามสกุล" required>
          <input type="email" name="email" placeholder="อีเมล" required>
          <input type="password" name="password" placeholder="รหัสผ่าน (อย่างน้อย 6 ตัว)" required>
          <button type="submit" class="secondary">สมัครสมาชิก</button>
        </form>
      </div>
    <?php else: ?>
      <?php if ($tab === 'home'): ?>
        <div class="card">
          <h3>สวัสดี, <?= htmlspecialchars($user['fullname']) ?></h3>
          <p style="margin:4px 0;font-size:13px;">บทบาท: <strong><?= htmlspecialchars($user['role']) ?></strong></p>
          <p style="margin:4px 0;font-size:13px;">หนังสือทั้งหมด <?= count($books) ?> เล่ม | กำลังถูกยืม <?= count($borrowedBooks) ?> เล่ม</p>
        </div>
      <?php endif; ?>

      <?php if ($tab === 'books'): ?>
        <h3>รายการหนังสือทั้งหมด</h3>
        <?php foreach ($books as $b): ?>
          <div class="card">
            <div class="row">
              <strong><?= htmlspecialchars($b['title']) ?></strong>
              <span class="<?= $b['status'] === 'available' ? 'status-available' : 'status-borrowed' ?>">
                <?= $b['status'] === 'available' ? 'ว่าง (ยืมได้)' : 'ถูกยืมแล้ว' ?>
              </span>
            </div>
            <div style="font-size:13px;color:#475569;margin:4px 0;">
              ผู้แต่ง: <?= htmlspecialchars($b['author']) ?> | ISBN: <?= htmlspecialchars($b['isbn']) ?>
            </div>
            <form method="post" style="margin-top:6px;">
              <input type="hidden" name="action" value="borrow">
              <input type="hidden" name="book_id" value="<?= (int) $b['id'] ?>">
              <?php if (in_array($user['role'], ['staff', 'admin'], true) && $b['status'] === 'available'): ?>
                <select name="target_user_id">
                  <option value="">-- ยืมในชื่อตัวเอง --</option>
                  <?php foreach ($allUsersForStaff as $u): ?>
                    <option value="<?= (int) $u['id'] ?>"><?= htmlspecialchars($u['fullname']) ?> (<?= htmlspecialchars($u['role']) ?>)</option>
                  <?php endforeach; ?>
                </select>
              <?php endif; ?>
              <button type="submit" <?= $b['status'] !== 'available' ? 'disabled' : '' ?>>
                <?= $b['status'] === 'available' ? 'ยืมหนังสือ' : 'ถูกยืมไปแล้ว' ?>
              </button>
            </form>
          </div>
        <?php endforeach; ?>
      <?php endif; ?>

      <?php if ($tab === 'return'): ?>
        <h3>คืนหนังสือ / รายการที่กำลังถูกยืม</h3>
        <?php if (empty($borrowedBooks)): ?>
          <div class="card">ไม่มีหนังสือที่ถูกยืมอยู่ในขณะนี้</div>
        <?php endif; ?>
        <?php foreach ($borrowedBooks as $bb): ?>
          <div class="card">
            <strong><?= htmlspecialchars($bb['title']) ?></strong>
            <div style="font-size:13px;color:#475569;margin:4px 0;">
              ผู้ยืม: <?= htmlspecialchars($bb['borrower_name']) ?> | วันที่ยืม: <?= htmlspecialchars($bb['borrow_date']) ?>
            </div>
            <form method="post">
              <input type="hidden" name="action" value="return">
              <input type="hidden" name="book_id" value="<?= (int) $bb['book_id'] ?>">
              <button type="submit">คืนหนังสือ</button>
            </form>
          </div>
        <?php endforeach; ?>
      <?php endif; ?>

      <?php if ($tab === 'history'): ?>
        <h3>ประวัติการยืมคืน</h3>
        <?php foreach ($history as $h): ?>
          <div class="card">
            <div class="row">
              <strong><?= htmlspecialchars($h['title']) ?></strong>
              <span class="<?= $h['status'] === 'returned' ? 'status-available' : 'status-borrowed' ?>">
                <?= $h['status'] === 'returned' ? 'คืนแล้ว' : 'กำลังยืม' ?>
              </span>
            </div>
            <div style="font-size:12px;color:#475569;margin-top:4px;">
              ผู้ยืม: <?= htmlspecialchars($h['borrower_name']) ?><br>
              ยืม: <?= htmlspecialchars($h['borrow_date']) ?><br>
              คืน: <?= htmlspecialchars($h['return_date'] ?? '-') ?>
            </div>
          </div>
        <?php endforeach; ?>
      <?php endif; ?>

      <?php if ($tab === 'manage' && in_array($user['role'], ['staff', 'admin'], true)): ?>
        <div class="card">
          <h3>เพิ่มรายการหนังสือ (Staff / Admin)</h3>
          <form method="post">
            <input type="hidden" name="action" value="add_book">
            <input type="text" name="title" placeholder="ชื่อหนังสือ" required>
            <input type="text" name="author" placeholder="ผู้แต่ง" required>
            <input type="text" name="isbn" placeholder="รหัส ISBN" required>
            <button type="submit">บันทึกหนังสือ</button>
          </form>
        </div>

        <?php if ($user['role'] === 'admin'): ?>
          <div class="card">
            <h3>รายชื่อสมาชิกทั้งหมด (Admin)</h3>
            <?php foreach ($members as $m): ?>
              <div style="padding:6px 0;border-bottom:1px solid #e2e8f0;font-size:13px;">
                <strong><?= htmlspecialchars($m['fullname']) ?></strong> (<?= htmlspecialchars($m['role']) ?>)<br>
                <span style="color:#64748b;"><?= htmlspecialchars($m['email']) ?></span>
              </div>
            <?php endforeach; ?>
          </div>
        <?php endif; ?>
      <?php endif; ?>
    <?php endif; ?>
  </div>
  <?php endif; ?>

  <?php if ($user): ?>
    <nav class="bottom-nav">
      <a href="?tab=home" class="<?= $tab === 'home' ? 'active' : '' ?>">หน้าหลัก</a>
      <a href="?tab=books" class="<?= $tab === 'books' ? 'active' : '' ?>">หนังสือ</a>
      <a href="?tab=return" class="<?= $tab === 'return' ? 'active' : '' ?>">คืนหนังสือ</a>
      <a href="?tab=history" class="<?= $tab === 'history' ? 'active' : '' ?>">ประวัติ</a>
      <?php if (in_array($user['role'], ['staff', 'admin'], true)): ?>
        <a href="?tab=manage" class="<?= $tab === 'manage' ? 'active' : '' ?>">จัดการ</a>
      <?php endif; ?>
    </nav>
  <?php endif; ?>
</div>
</body>
</html>