const authOverlay = document.querySelector("#auth-overlay");
const authLoginCard = document.querySelector("#auth-login-card");
const authAccountCard = document.querySelector("#auth-account-card");
const authLoginPanel = document.querySelector("#auth-login-panel");
const authLoginForm = document.querySelector("#auth-login-form");
const authRegisterForm = document.querySelector("#auth-register-form");
const authLoginTab = document.querySelector("#auth-login-tab");
const authRegisterTab = document.querySelector("#auth-register-tab");
const authLoginStatus = document.querySelector("#auth-login-status");
const authRegisterStatus = document.querySelector("#auth-register-status");
const authSocialStatus = document.querySelector("#auth-social-status");
const authGoogleButton = document.querySelector("#auth-google-button");
const authRegisterSubmit = document.querySelector("#auth-register-submit");
const headerCoinPill = document.querySelector("#header-coin-pill");
const headerCoinBalance = document.querySelector("#header-coin-balance");
const headerAccountButton = document.querySelector("#header-account-button");
const headerAccountLabel = document.querySelector("#header-account-label");
const authAccountEmail = document.querySelector("#auth-account-email");
const authLogoutButton = document.querySelector("#auth-logout");
const authCloseAccountButton = document.querySelector("#auth-close-account");
const profileAccountName = document.querySelector("#profile-account-name");
const profileAvatarPreview = document.querySelector("#profile-avatar-preview");
const profileAvatarFallback = document.querySelector("#profile-avatar-fallback");
const profileAvatarInput = document.querySelector("#profile-avatar-input");
const profileEditToggle = document.querySelector("#profile-edit-toggle");
const profileEditForm = document.querySelector("#profile-edit-form");
const profileNameInput = document.querySelector("#profile-name-input");
const profileEmailInput = document.querySelector("#profile-email-input");
const profileEditStatus = document.querySelector("#profile-edit-status");
let signedInUserId = "";
let authRedirectFailed = false;
let provisioningCheck = null;

function showAuthStatus(element, message, isSuccess = false) {
  element.textContent = message;
  element.hidden = false;
  element.classList.toggle("is-success", isSuccess);
}

function clearAuthStatus(element) {
  element.textContent = "";
  element.hidden = true;
  element.classList.remove("is-success");
}

function setAuthMode(mode) {
  const registering = mode === "register";
  authLoginPanel.hidden = registering;
  authRegisterForm.hidden = !registering;
  authLoginTab.classList.toggle("is-active", !registering);
  authRegisterTab.classList.toggle("is-active", registering);
  authLoginTab.setAttribute("aria-selected", String(!registering));
  authRegisterTab.setAttribute("aria-selected", String(registering));
  clearAuthStatus(authLoginStatus);
  clearAuthStatus(authRegisterStatus);
  clearAuthStatus(authSocialStatus);
}

function getAuthErrorMessage(error) {
  if (error && typeof error.message === "string" && error.message) {
    return error.message;
  }
  return "Kutilmagan xatolik yuz berdi.";
}

function setPageInteractionLocked(locked) {
  Array.from(document.body.children).forEach((element) => {
    if (element !== authOverlay && "inert" in element) {
      element.inert = locked;
    }
  });
}

function showAuthGate() {
  authLoginCard.hidden = false;
  authAccountCard.hidden = true;
  authOverlay.classList.remove("is-hidden");
  document.body.classList.add("auth-gate");
  setPageInteractionLocked(true);
}

async function unlockSite(session) {
  const userId = session?.user?.id;
  if (!userId || !window.maxEduSupabase) {
    showAuthGate();
    showAuthStatus(authLoginStatus, "Hisob sessiyasini tekshirib bo‘lmadi. Qayta kiring.");
    return false;
  }

  if (!provisioningCheck || provisioningCheck.userId !== userId) {
    const check = window.maxEduSupabase
      .from("profiles")
      .select("is_provisioned, account_code, login_id, full_name")
      .eq("id", userId)
      .maybeSingle();
    provisioningCheck = { userId, promise: check };
  }

  const { data: profile, error: profileError } = await provisioningCheck.promise;
  if (provisioningCheck?.userId === userId) {
    provisioningCheck = null;
  }
  if (profileError) {
    console.error("Hisob ruxsatini tekshirib bo‘lmadi:", profileError);
    showAccountCard(session, "Hisobni tasdiqlab bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.");
    authCloseAccountButton.hidden = true;
    return false;
  }
  if (!profile?.is_provisioned) {
    showAccountCard(session, "Bu hisob admin tomonidan faollashtirilmagan. Admin bilan bog‘laning.");
    authCloseAccountButton.hidden = true;
    return false;
  }

  signedInUserId = session?.user?.id || "";
  authRedirectFailed = false;
  authOverlay.classList.add("is-hidden");
  document.body.classList.remove("auth-gate");
  setPageInteractionLocked(false);
  authLoginCard.hidden = false;
  authAccountCard.hidden = true;
  headerAccountLabel.textContent = "Hisob";
  authAccountEmail.textContent = profile.login_id
    ? `ID: ${profile.account_code} · Login: ${profile.login_id}`
    : session?.user?.email || "";
  headerAccountButton.setAttribute("aria-label", "Hisobni boshqarish");
  headerCoinPill.hidden = true;
  if (signedInUserId) {
    loadStudentCoinBalance();
    if (activeCourseUuid) {
      loadCourseLearningTasks(activeCourseUuid);
    }
  }
  return true;
}

async function loadProfileCard(session) {
  const fallbackName = session?.user?.user_metadata?.full_name
    || session?.user?.email?.split("@")[0]
    || "O‘quvchi";
  let profile = null;
  if (window.maxEduSupabase && session?.user?.id) {
    const { data } = await window.maxEduSupabase
      .from("profiles")
      .select("full_name, auth_email, avatar_url")
      .eq("id", session.user.id)
      .maybeSingle();
    profile = data;
  }

  const name = profile?.full_name || fallbackName;
  const email = profile?.auth_email || session?.user?.email || "";
  const avatar = profile?.avatar_url || localStorage.getItem("maxEduProfileAvatar") || "";
  profileAccountName.textContent = name;
  profileNameInput.value = name;
  profileEmailInput.value = email;
  authAccountEmail.textContent = email;
  profileAvatarFallback.textContent = name.trim().charAt(0).toUpperCase() || "M";

  if (avatar) {
    profileAvatarPreview.src = avatar;
    profileAvatarPreview.hidden = false;
    profileAvatarFallback.hidden = true;
  } else {
    profileAvatarPreview.hidden = true;
    profileAvatarFallback.hidden = false;
  }

  const taskCards = document.querySelectorAll(".learning-task-card");
  const completedCards = document.querySelectorAll(".learning-task-card.is-completed");
  document.querySelector("#profile-task-count").textContent = String(taskCards.length);
  document.querySelector("#profile-completed-count").textContent = String(completedCards.length);
  document.querySelector("#profile-coin-count").textContent =
    document.querySelector("#learning-coin-total")?.textContent || "0";
}

function showAccountCard(session, message = "") {
  authLoginCard.hidden = true;
  authAccountCard.hidden = false;
  authAccountEmail.textContent = message || session?.user?.email || "";
  authCloseAccountButton.hidden = false;
  authOverlay.classList.remove("is-hidden");
  document.body.classList.add("auth-gate");
  setPageInteractionLocked(true);
  loadProfileCard(session);
}

async function signInWithProvider(provider, providerLabel) {
  if (!window.maxEduSupabase) {
    showAuthStatus(authSocialStatus, "Ijtimoiy tarmoq orqali kirish mavjud emas. Supabase sozlamasini tekshiring.");
    return;
  }
  if (window.location.protocol === "file:") {
    showAuthStatus(authSocialStatus, "Google orqali kirish uchun saytni localhost yoki HTTPS manzilda oching. So‘ng manzilni Supabase Redirect URLs ro‘yxatiga qo‘shing.");
    return;
  }

  clearAuthStatus(authSocialStatus);
  authGoogleButton.disabled = true;

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    let providerEnabled;

    try {
      const settingsResponse = await fetch(`${window.MAX_EDU_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: window.MAX_EDU_SUPABASE_PUBLISHABLE_KEY },
        signal: controller.signal
      });
      if (!settingsResponse.ok) {
        throw new Error(`Supabase sozlamalarini tekshirishda HTTP ${settingsResponse.status} xatosi.`);
      }
      const settings = await settingsResponse.json();
      providerEnabled = settings?.external?.[provider] === true;
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (!providerEnabled) {
      showAuthStatus(
        authSocialStatus,
        `${providerLabel} orqali kirish Supabase loyihasida yoqilmagan. Supabase Dashboard > Authentication > Providers bo‘limida provayderni sozlang.`
      );
      return;
    }

    const redirectUrl = new URL(window.location.href);
    redirectUrl.hash = "";
    const { error } = await window.maxEduSupabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirectUrl.toString() }
    });

    if (error) {
      const setupHint = /unsupported provider|provider.*not enabled|redirect.?uri|redirect url/i.test(error.message)
        ? " Supabase Dashboard > Authentication > Providers bo‘limida provayderni yoqing va sayt manzilini URL Configuration > Redirect URLs ro‘yxatiga qo‘shing."
        : "";
      showAuthStatus(authSocialStatus, `${providerLabel} orqali kirib bo‘lmadi: ${error.message}.${setupHint}`);
    }
  } catch (error) {
    console.error(`${providerLabel} orqali kirishda xatolik:`, error);
    const detail = error?.name === "AbortError"
      ? "Supabase provayderi holatini tekshirish vaqti tugadi."
      : getAuthErrorMessage(error);
    showAuthStatus(authSocialStatus, `${providerLabel} orqali kirib bo‘lmadi: ${detail}`);
  } finally {
    authGoogleButton.disabled = false;
  }
}

authGoogleButton.addEventListener("click", () => {
  signInWithProvider("google", "Google");
});

authLoginTab.addEventListener("click", () => setAuthMode("login"));
authRegisterTab.addEventListener("click", () => setAuthMode("register"));

authLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!window.maxEduSupabase) {
    showAuthStatus(authLoginStatus, "Kirish hozircha mavjud emas. Supabase sozlamasini tekshiring.");
    return;
  }

  const loginId = document.querySelector("#auth-login-id").value.trim().toLowerCase();
  const password = document.querySelector("#auth-login-password").value;
  const submitButton = authLoginForm.querySelector('button[type="submit"]');
  clearAuthStatus(authLoginStatus);
  submitButton.disabled = true;

  try {
    if (loginId.includes("@")) {
      const { data, error } = await window.maxEduSupabase.auth.signInWithPassword({
        email: loginId,
        password
      });
      if (error || !data.session) {
        if (error) {
          console.error("Email orqali kirib bo‘lmadi:", error);
        }
        showAuthStatus(authLoginStatus, "Email yoki parol noto‘g‘ri. Email tasdiqlanganini ham tekshiring.");
        return;
      }
      await unlockSite(data.session);
      return;
    }

    const { data, error } = await window.maxEduSupabase.functions.invoke("sign-in-by-login", {
      body: { loginId, password }
    });

    if (error) {
      console.error("Login ID orqali kirib bo‘lmadi:", error);
      showAuthStatus(authLoginStatus, "Login ID yoki parol noto‘g‘ri, yoki kirish xizmati hozir ishlamayapti.");
      return;
    }
    if (!data?.session?.access_token || !data.session.refresh_token) {
      showAuthStatus(authLoginStatus, "Kirish yakunlanmadi. Login ID va parolni tekshiring.");
      return;
    }
    const { error: sessionError } = await window.maxEduSupabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
    if (sessionError) {
      throw sessionError;
    }
    await unlockSite(data.session);
  } catch (error) {
    console.error("Supabase hisobiga kirib bo‘lmadi:", error);
    showAuthStatus(authLoginStatus, `Kirishda xatolik: ${getAuthErrorMessage(error)}`);
  } finally {
    submitButton.disabled = false;
  }
});

authRegisterForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearAuthStatus(authRegisterStatus);
  if (!window.maxEduSupabase) {
    showAuthStatus(authRegisterStatus, "Ro‘yxatdan o‘tish hozircha mavjud emas. Birozdan so‘ng qayta urinib ko‘ring.");
    return;
  }

  const fullName = document.querySelector("#auth-register-name").value.trim();
  const email = document.querySelector("#auth-register-email").value.trim().toLowerCase();
  const password = document.querySelector("#auth-register-password").value;
  const confirmPassword = document.querySelector("#auth-register-password-confirm").value;
  if (fullName.length < 2 || fullName.length > 80) {
    showAuthStatus(authRegisterStatus, "Ism 2–80 belgidan iborat bo‘lishi kerak.");
    return;
  }
  if (password !== confirmPassword) {
    showAuthStatus(authRegisterStatus, "Parollar bir xil emas.");
    return;
  }

  authRegisterSubmit.disabled = true;
  try {
    const { data, error } = await window.maxEduSupabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: "student",
          registration_source: "public"
        }
      }
    });
    if (error) {
      console.error("Ro‘yxatdan o‘tib bo‘lmadi:", error);
      let message = "Hisob yaratilmadi. Email va parolni tekshirib, qayta urinib ko‘ring.";
      if (/already registered|already exists/i.test(error.message)) {
        message = "Bu email bilan hisob mavjud. Kirish bo‘limidan foydalaning.";
      } else if (/signups?.*(not allowed|disabled)/i.test(error.message)) {
        message = "Ro‘yxatdan o‘tish hozircha o‘chiq. Admin Supabase Auth sozlamasidan ruxsat berishi kerak.";
      }
      showAuthStatus(authRegisterStatus, message);
      return;
    }
    if (!data?.user) {
      showAuthStatus(authRegisterStatus, "Hisob yaratish tasdiqlanmadi. Qayta urinib ko‘ring.");
      return;
    }

    authRegisterForm.reset();
    if (data.session) {
      const unlocked = await unlockSite(data.session);
      if (!unlocked) {
        showAuthStatus(authRegisterStatus, "Hisob yaratildi, ammo unga kirishni tasdiqlab bo‘lmadi. Qayta kirib ko‘ring.");
      }
      return;
    }

    showAuthStatus(
      authRegisterStatus,
      "Hisob yaratildi. Emailingizga kelgan tasdiqlash havolasini ochib, so‘ng email va parol bilan kiring.",
      true
    );
  } catch (error) {
    console.error("Ro‘yxatdan o‘tishda tarmoq xatosi:", error);
    showAuthStatus(authRegisterStatus, "Ulanishda muammo yuz berdi. Internetni tekshirib, qayta urinib ko‘ring.");
  } finally {
    authRegisterSubmit.disabled = false;
  }
});

headerAccountButton.addEventListener("click", async () => {
  if (!window.maxEduSupabase) {
    showAuthGate();
    return;
  }
  try {
    const { data, error } = await window.maxEduSupabase.auth.getSession();
    if (error) throw error;
    if (data.session) {
      showAccountCard(data.session);
    } else {
      showAuthGate();
    }
  } catch (error) {
    console.error("Supabase hisob holatini tekshirib bo‘lmadi:", error);
    showAuthGate();
    showAuthStatus(authLoginStatus, `Hisob holatini tekshirib bo‘lmadi: ${getAuthErrorMessage(error)}`);
  }
});

authCloseAccountButton.addEventListener("click", () => {
  authRedirectFailed = false;
  authOverlay.classList.add("is-hidden");
  document.body.classList.remove("auth-gate");
  setPageInteractionLocked(false);
});

profileEditToggle.addEventListener("click", () => {
  const opening = profileEditForm.hidden;
  profileEditForm.hidden = !opening;
  profileEditToggle.setAttribute("aria-expanded", String(opening));
  profileEditToggle.textContent = opening ? "Tahrirni yopish" : "Hisobni tahrirlash";
});

function showProfileEditStatus(message, isError = true) {
  profileEditStatus.textContent = message;
  profileEditStatus.hidden = false;
  profileEditStatus.classList.toggle("is-error", isError);
  profileEditStatus.classList.toggle("is-success", !isError);
}

function resizeProfileImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Rasmni o‘qib bo‘lmadi."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Rasm formati qo‘llab-quvvatlanmadi."));
      image.onload = () => {
        const size = 360;
        const scale = Math.min(size / image.width, size / image.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

profileAvatarInput.addEventListener("change", async () => {
  const file = profileAvatarInput.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showProfileEditStatus("Faqat rasm faylini tanlang.");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    showProfileEditStatus("Rasm hajmi 8 MB dan kichik bo‘lishi kerak.");
    return;
  }
  try {
    const avatarUrl = await resizeProfileImage(file);
    localStorage.setItem("maxEduProfileAvatar", avatarUrl);
    profileAvatarPreview.src = avatarUrl;
    profileAvatarPreview.hidden = false;
    profileAvatarFallback.hidden = true;

    if (window.maxEduSupabase && signedInUserId) {
      const { error } = await window.maxEduSupabase
        .from("profiles")
        .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
        .eq("id", signedInUserId);
      if (error) throw error;
    }
    showProfileEditStatus("Profil rasmi saqlandi.", false);
  } catch (error) {
    showProfileEditStatus(error?.message || "Profil rasmini saqlab bo‘lmadi.");
  }
});

profileEditForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = profileNameInput.value.trim();
  const email = profileEmailInput.value.trim();
  if (name.length < 2 || !email) {
    showProfileEditStatus("Ism va email maydonlarini to‘ldiring.");
    return;
  }

  const submitButton = document.querySelector("#profile-edit-submit");
  submitButton.disabled = true;
  clearAuthStatus(profileEditStatus);
  try {
    const avatarUrl = localStorage.getItem("maxEduProfileAvatar") || "";
    if (window.maxEduSupabase && signedInUserId) {
      const { error: profileError } = await window.maxEduSupabase
        .from("profiles")
        .update({
          full_name: name,
          auth_email: email,
          avatar_url: avatarUrl || null,
          updated_at: new Date().toISOString()
        })
        .eq("id", signedInUserId);
      if (profileError) throw profileError;

      const { error: authError } = await window.maxEduSupabase.auth.updateUser({
        email,
        data: { full_name: name, avatar_url: avatarUrl }
      });
      if (authError) throw authError;
    }

    profileAccountName.textContent = name;
    authAccountEmail.textContent = email;
    profileAvatarFallback.textContent = name.charAt(0).toUpperCase();
    showProfileEditStatus("Profil ma’lumotlari saqlandi.", false);
  } catch (error) {
    showProfileEditStatus(error?.message || "Profilni tahrirlab bo‘lmadi.");
  } finally {
    submitButton.disabled = false;
  }
});

authLogoutButton.addEventListener("click", async () => {
  authLogoutButton.disabled = true;
  try {
    const { error } = await window.maxEduSupabase.auth.signOut();
    if (error) {
      showAuthStatus(authLoginStatus, `Hisobdan chiqib bo‘lmadi: ${error.message}`);
      authAccountCard.hidden = true;
      authLoginCard.hidden = false;
      return;
    }

    headerAccountLabel.textContent = "Kirish";
    headerAccountButton.setAttribute("aria-label", "Hisobga kirish yoki hisob yaratish");
    signedInUserId = "";
    showAuthGate();
  } catch (error) {
    console.error("Supabase hisobidan chiqib bo‘lmadi:", error);
    showAuthStatus(authLoginStatus, `Hisobdan chiqishda xatolik: ${getAuthErrorMessage(error)}`);
  } finally {
    authLogoutButton.disabled = false;
  }
});

async function initializeAuthGate() {
  if (!window.maxEduSupabase) {
    showAuthGate();
    showAuthStatus(authLoginStatus, "Kirish xizmati sozlanmagan. Admin bilan bog‘laning.");
    return;
  }

  try {
    const { data, error } = await window.maxEduSupabase.auth.getSession();
    if (error) throw error;
    if (data.session) {
      await unlockSite(data.session);
    } else {
      showAuthGate();
    }
  } catch (error) {
    console.error("Supabase sessiyasini tekshirib bo‘lmadi:", error);
    showAuthGate();
    showAuthStatus(authLoginStatus, "Sessiyani tekshirib bo‘lmadi. Qayta urinib ko‘ring.");
  }

  const redirectUrl = new URL(window.location.href);
  const queryParams = redirectUrl.searchParams;
  const hashParams = new URLSearchParams(redirectUrl.hash.slice(1));
  const oauthError = queryParams.get("error_description")
    || hashParams.get("error_description")
    || queryParams.get("error")
    || hashParams.get("error");

  if (oauthError) {
    authRedirectFailed = true;
    for (const params of [queryParams, hashParams]) {
      params.delete("error");
      params.delete("error_code");
      params.delete("error_description");
    }
    redirectUrl.search = queryParams.toString() ? `?${queryParams.toString()}` : "";
    redirectUrl.hash = hashParams.toString() ? `#${hashParams.toString()}` : "";
    window.history.replaceState(window.history.state, "", redirectUrl.toString());
    showAuthGate();
    showAuthStatus(authSocialStatus, `Ijtimoiy tarmoq orqali kirish yakunlanmadi: ${oauthError}`);
  }

  window.maxEduSupabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
      window.setTimeout(() => {
        unlockSite(session);
      }, 0);
    } else {
      headerAccountLabel.textContent = "Kirish";
      signedInUserId = "";
      headerCoinPill.hidden = true;
      if (authRedirectFailed) {
        return;
      }
      showAuthGate();
    }
  });
}

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuToggle && navigation) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menyuni ochish");
    navigation.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Menyuni ochish" : "Menyuni yopish");
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });
}

const categoryFilters = Array.from(document.querySelectorAll(".category-filter"));
const courseCards = Array.from(document.querySelectorAll(".course-card"));
const courseDataStatus = document.querySelector("#course-data-status");
const headerSearch = document.querySelector("#header-search");
const searchInput = document.querySelector("#course-search");
const searchToggle = document.querySelector(".search-toggle");
const searchPanel = document.querySelector("#search-results");
const searchResults = document.querySelector(".search-results");
const searchEmpty = document.querySelector(".search-empty");
const coursesSection = document.querySelector(".courses-section");
const reviewsSection = document.querySelector("#fikrlar");
const reviewForm = document.querySelector("#review-form");
const reviewNameInput = document.querySelector("#review-name");
const reviewRatingInput = document.querySelector("#review-rating");
const reviewMessageInput = document.querySelector("#review-message");
const reviewStatus = document.querySelector("#review-status");
const reviewsStatus = document.querySelector("#reviews-status");
const reviewsList = document.querySelector("#reviews-list");
const reviewsEmpty = document.querySelector("#reviews-empty");
const courseDetail = document.querySelector("#course-detail");
const detailTitle = document.querySelector("#detail-title");
const detailCategory = document.querySelector("#detail-category");
const detailDescription = document.querySelector("#detail-description");
const detailBack = document.querySelector("#detail-back");
const coursePriceLabel = document.querySelector("#course-price");
const coursePaymentForm = document.querySelector("#course-payment-form");
const paymentStudentName = document.querySelector("#payment-student-name");
const paymentStudentPhone = document.querySelector("#payment-student-phone");
const coursePaymentButton = document.querySelector("#course-payment-button");
const coursePaymentStatus = document.querySelector("#course-payment-status");
const clickPaymentReturn = document.querySelector("#click-payment-return");
const courseLessonLink = document.querySelector("#course-lesson-link");
const courseLessonStatus = document.querySelector("#course-lesson-status");
const learningTaskList = document.querySelector("#learning-task-list");
const learningTasksStatus = document.querySelector("#learning-tasks-status");
const learningCoinBalanceBox = document.querySelector("#learning-coin-balance");
const learningCoinTotal = document.querySelector("#learning-coin-total");
const monthlyHomeworkValue = document.querySelector("#course-monthly-homework-value");
const monthlyHomeworkLabel = document.querySelector("#course-monthly-homework-label");
const teacherStatus = document.querySelector("#teacher-status");
const teacherList = document.querySelector("#teacher-list");
const noTeachers = document.querySelector("#no-teachers");
const courseSlugAliases = {
  "math-base": ["matematika"],
  "english-base": ["ingliz-tili"],
  "biology-base": ["biologiya"],
  "russian-base": ["rus-tili"],
  "preschool-base": ["pochemuchka-ru", "pochemuchka-uz"]
};
const courseTitleAliases = {
  matematika: ["matematika"],
  "ingliz tili": ["ingliz-tili"],
  biologiya: ["biologiya"],
  "rus tili": ["rus-tili"],
  "maktabgacha tayyorlov": ["pochemuchka-ru", "pochemuchka-uz"],
  почемучка: ["pochemuchka-ru", "pochemuchka-uz"]
};
const validIconClasses = new Set([
  "math-icon",
  "english-icon",
  "biology-icon",
  "russian-icon",
  "preschool-icon"
]);
let activeCourseCard = null;
let activeCourseUuid = "";
let activeCoursePriceUzs = 350000;
let monthlyHomeworkRefreshTimeout = null;
let nextTeacherSortOrder = 0;
let isAdmin = false;

courseCards.forEach((card) => {
  card.dataset.published = "true";
  card.dataset.ready = "true";
  card.dataset.coursePriceUzs = "350000";
});

function showCourseStatus(message, isError) {
  courseDataStatus.textContent = message;
  courseDataStatus.classList.toggle("is-error", isError);
}

function showTeacherStatus(message, isError) {
  teacherStatus.textContent = message;
  teacherStatus.classList.toggle("is-error", isError);
}

function showReviewStatus(message, isError) {
  reviewStatus.textContent = message;
  reviewStatus.classList.toggle("is-error", isError);
}

function showReviewsStatus(message, isError) {
  reviewsStatus.textContent = message;
  reviewsStatus.classList.toggle("is-error", isError);
}

function showCoursePaymentStatus(message, isError) {
  coursePaymentStatus.textContent = message;
  coursePaymentStatus.classList.toggle("is-error", isError);
}

function formatPrice(amount) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

async function loadSiteContent() {
  if (!window.maxEduSupabase) {
    return;
  }

  let result;
  try {
    result = await window.maxEduSupabase
      .from("site_content")
      .select("content_key, content_value");
  } catch (error) {
    console.error("Landing sahifa matnlarini yuklab bo‘lmadi:", error);
    return;
  }

  if (result.error) {
    console.error("Landing sahifa matnlarini yuklab bo‘lmadi:", result.error);
    return;
  }

  const content = new Map(result.data.map((entry) => [entry.content_key, entry.content_value]));
  document.querySelectorAll("[data-site-content]").forEach((element) => {
    const value = content.get(element.dataset.siteContent);
    if (typeof value === "string") {
      element.textContent = value;
    }
  });
}

function showLearningStatus(message, isError = false) {
  learningTasksStatus.textContent = message;
  learningTasksStatus.classList.toggle("is-error", isError);
}

async function loadStudentCoinBalance() {
  if (!window.maxEduSupabase || !signedInUserId) {
    headerCoinPill.hidden = true;
    learningCoinBalanceBox.hidden = true;
    updateCoinShopBalance(0);
    return 0;
  }

  let result;
  try {
    const [earnedResult, spentResult] = await Promise.all([
      window.maxEduSupabase
        .from("student_coin_transactions")
        .select("amount")
        .eq("user_id", signedInUserId),
      window.maxEduSupabase
        .from("coin_shop_redemptions")
        .select("coin_cost, item_key, status")
        .eq("user_id", signedInUserId)
        .neq("status", "cancelled")
    ]);
    result = earnedResult;
    if (earnedResult.error) throw earnedResult.error;
    const earned = earnedResult.data.reduce((total, transaction) => total + Number(transaction.amount), 0);
    const shopTableMissing = spentResult.error && (
      spentResult.error.code === "PGRST205"
      || spentResult.error.code === "42P01"
      || /coin_shop_redemptions|relation .* does not exist/i.test(spentResult.error.message || "")
    );
    const spentRedemptions = shopTableMissing ? [] : (spentResult.data || []);
    if (spentResult.error && !shopTableMissing) throw spentResult.error;
    const spent = spentRedemptions.reduce((total, redemption) => total + Number(redemption.coin_cost), 0);
    const balance = Math.max(0, earned - spent);
    headerCoinBalance.textContent = String(balance);
    learningCoinTotal.textContent = String(balance);
    headerCoinPill.hidden = false;
    learningCoinBalanceBox.hidden = false;
    updateCoinShopBalance(balance);
    return balance;
  } catch (error) {
    console.error("Coin balansini yuklab bo‘lmadi:", error);
    headerCoinPill.hidden = true;
    learningCoinBalanceBox.hidden = true;
    updateCoinShopBalance(0);
    return 0;
  }
}

const coinShopItems = {
  pen: { name: "Ruchka", cost: 10 },
  notebook: { name: "Daftar", cost: 20 },
  paper_a4: { name: "A4 qog‘oz", cost: 2 },
  stickers: { name: "Nakleyka to‘plami", cost: 40 },
  course_discount: { name: "Fanlar uchun 10% chegirma", cost: 300 }
};

function updateCoinShopBalance(balance) {
  const balanceElement = document.querySelector("#shop-coin-balance");
  const loginButton = document.querySelector("#shop-login-button");
  if (balanceElement) {
    balanceElement.textContent = String(balance);
  }
  if (loginButton) {
    loginButton.hidden = Boolean(signedInUserId);
  }

  document.querySelectorAll("[data-shop-buy]").forEach((button) => {
    const item = coinShopItems[button.dataset.shopBuy];
    button.disabled = !item || (Boolean(signedInUserId) && balance < item.cost);
  });
}

function showCoinShopStatus(message, isError = false) {
  const status = document.querySelector("#coin-shop-status");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

document.querySelector("#shop-login-button")?.addEventListener("click", () => {
  showAuthGate();
});

document.querySelectorAll("[data-shop-buy]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!signedInUserId) {
      showCoinShopStatus("Coin bilan xarid qilish uchun avval hisobga kiring.", true);
      showAuthGate();
      return;
    }

    const item = coinShopItems[button.dataset.shopBuy];
    if (!item) return;
    button.disabled = true;
    showCoinShopStatus(`${item.name} olinmoqda...`);

    let response;
    try {
      response = await window.maxEduSupabase.rpc("redeem_coin_shop_item", {
        p_item_key: button.dataset.shopBuy
      });
    } catch (error) {
      console.error("Coin do‘koni xaridini bajarib bo‘lmadi:", error);
      showCoinShopStatus("Xaridni bajarishda tarmoq xatosi yuz berdi.", true);
      button.disabled = false;
      return;
    }

    if (response.error) {
      const redeemError = response.error.message || "";
      if (/function .* does not exist|PGRST202|coin_shop_redemptions/i.test(redeemError)) {
        showCoinShopStatus("Coin do‘koni hozir yangilanmoqda. Bir ozdan keyin yana urinib ko‘ring.", true);
      } else if (/coin yetarli emas/i.test(redeemError)) {
        showCoinShopStatus("Coin yetarli emas. Vazifalarni bajaring va yana urinib ko‘ring.", true);
      } else if (/foydalanilmagan 10% chegirma/i.test(redeemError)) {
        showCoinShopStatus("Sizda foydalanilmagan 10% chegirma kuponi bor.", true);
      } else {
        showCoinShopStatus("Xaridni hozir bajarib bo‘lmadi. Iltimos, birozdan keyin qayta urinib ko‘ring.", true);
      }
      button.disabled = false;
      return;
    }

    showCoinShopStatus(
      `${item.name} muvaffaqiyatli olindi! Qolgan balans: ${response.data.balance} coin.`,
      false
    );
    await loadStudentCoinBalance();
  });
});

updateCoinShopBalance(0);

function makeSignInPrompt() {
  const prompt = document.createElement("div");
  const message = document.createElement("p");
  const button = document.createElement("button");

  message.textContent = "Testlar va coin balansini ko‘rish uchun hisobga kiring.";
  button.className = "learning-task-action";
  button.type = "button";
  button.textContent = "Kirish";
  button.addEventListener("click", showAuthGate);
  prompt.append(message, button);
  return prompt;
}

function setTaskResult(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
  element.classList.remove("is-notice");
}

function setTaskNotice(element, message) {
  element.textContent = message;
  element.classList.remove("is-error");
  element.classList.add("is-notice");
}

function renderHomeworkForm(task, card, previousSubmission) {
  const status = document.createElement("p");
  status.className = "learning-task-result";

  if (previousSubmission?.status === "pending") {
    status.textContent = "Uy vazifangiz yuborildi va tekshiruvni kutmoqda.";
    card.append(status);
    return;
  }
  if (previousSubmission?.status === "approved") {
    status.textContent = `Uy vazifangiz tasdiqlandi. ${task.coin_reward} coin berildi.`;
    card.append(status);
    card.classList.add("is-completed");
    return;
  }
  if (previousSubmission?.status === "rejected") {
    status.textContent = previousSubmission.feedback
      ? `Qayta ishlash kerak: ${previousSubmission.feedback}`
      : "Javob qayta ishlash uchun yuborildi. Tuzatib, yana topshirishingiz mumkin.";
    status.classList.add("learning-review-feedback");
    card.append(status);
  }

  const form = document.createElement("form");
  const label = document.createElement("label");
  const answer = document.createElement("textarea");
  const submit = document.createElement("button");
  const result = document.createElement("p");

  form.className = "learning-homework-form";
  label.textContent = "Javobingiz";
  answer.minLength = 1;
  answer.maxLength = 5000;
  answer.required = true;
  answer.placeholder = "Uy vazifangizni shu yerga yozing...";
  label.append(answer);
  submit.className = "learning-submit-button";
  submit.type = "submit";
  submit.textContent = "Tekshiruvga yuborish";
  result.className = "learning-task-result";
  result.hidden = true;
  form.append(label, submit, result);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!signedInUserId) {
      setTaskResult(result, "Uy vazifasini topshirish uchun hisobga kiring.", true);
      result.hidden = false;
      showAuthGate();
      return;
    }
    const text = answer.value.trim();
    if (text.length < 1 || text.length > 5000) {
      answer.focus();
      return;
    }

    submit.disabled = true;
    let response;
    try {
      response = await window.maxEduSupabase.rpc("submit_homework", {
        p_task_id: task.id,
        p_answer: text
      });
    } catch (error) {
      console.error("Uy vazifasini yuborib bo‘lmadi:", error);
      setTaskResult(result, "Uy vazifasini yuborishda tarmoq xatosi yuz berdi.", true);
      result.hidden = false;
      submit.disabled = false;
      return;
    }
    submit.disabled = false;
    if (response.error) {
      console.error("Uy vazifasini yuborib bo‘lmadi:", response.error);
      setTaskResult(result, `Yuborilmadi: ${response.error.message}`, true);
      result.hidden = false;
      return;
    }

    if (response.data?.auto_checked && response.data.status === "rejected") {
      setTaskResult(result, response.data.feedback || "Javob noto‘g‘ri. Yana urinib ko‘ring.", true);
      result.hidden = false;
      return;
    }

    answer.disabled = true;
    submit.hidden = true;
    setTaskResult(
      result,
      response.data?.auto_checked
        ? `To‘g‘ri javob! ${response.data.coins_awarded || 0} coin oldingiz.`
        : "Uy vazifangiz yuborildi va tekshiruvni kutmoqda."
    );
    result.hidden = false;
    recordCourseActivity();
    await loadCourseLearningTasks(activeCourseUuid);
  });
  card.append(form);
}

function renderQuizForm(task, questions, card, hasEarnedCoins) {
  const form = document.createElement("form");
  const result = document.createElement("p");
  let rewardAlreadyEarned = hasEarnedCoins;
  form.className = "learning-quiz-form";
  result.className = "learning-task-result";
  result.hidden = true;

  questions.forEach((question, questionIndex) => {
    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    fieldset.className = "learning-question";
    legend.textContent = `${questionIndex + 1}. ${question.prompt}`;
    fieldset.append(legend);

    question.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      const text = document.createElement("span");
      label.className = "learning-answer-option";
      radio.type = "radio";
      radio.name = `answer-${question.id}`;
      radio.value = String(optionIndex + 1);
      radio.required = true;
      text.textContent = option;
      radio.addEventListener("change", () => {
        fieldset.querySelectorAll(".learning-answer-option").forEach((optionLabel) => {
          optionLabel.classList.remove("is-selected");
        });
        label.classList.add("is-selected");
      });
      label.append(radio, text);
      fieldset.append(label);
    });
    form.append(fieldset);
  });

  const submit = document.createElement("button");
  submit.className = "learning-submit-button";
  submit.type = "submit";
  submit.textContent = "Javoblarni tekshirish";
  form.append(submit, result);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!signedInUserId) {
      setTaskResult(result, "Testni topshirish uchun hisobga kiring.", true);
      result.hidden = false;
      showAuthGate();
      return;
    }
    if (!form.reportValidity()) {
      return;
    }

    const answers = questions.map((question) => ({
      question_id: question.id,
      option: Number(form.querySelector(`input[name="answer-${question.id}"]:checked`).value)
    }));
    submit.disabled = true;
    let response;
    try {
      response = await window.maxEduSupabase.rpc("submit_learning_quiz", {
        p_task_id: task.id,
        p_answers: answers
      });
    } catch (error) {
      console.error("Test javoblarini tekshirib bo‘lmadi:", error);
      setTaskNotice(result, "Javoblar tekshirilmadi. Internetni tekshirib, sahifani qayta yuklang.");
      result.hidden = false;
      submit.disabled = false;
      return;
    }
    submit.disabled = false;

    if (response.error) {
      console.error("Test javoblarini tekshirib bo‘lmadi:", response.error);
      setTaskNotice(result, "Test hozir topshirishga tayyor emas. Sahifani qayta yuklang.");
      result.hidden = false;
      submit.disabled = true;
      return;
    }

    const outcome = response.data;
    let rewardMessage = "70% dan kam natija uchun coin berilmaydi. Yana urinib ko‘ring.";
    if (outcome.coins_awarded > 0) {
      rewardMessage = `Ajoyib! +${outcome.coins_awarded} coin oldingiz.`;
      rewardAlreadyEarned = true;
    } else if (outcome.score_percent >= 70 && rewardAlreadyEarned) {
      rewardMessage = "Bu test uchun coin mukofotini avval olgansiz.";
    }
    setTaskResult(
      result,
      `Natija: ${outcome.correct_answers}/${outcome.total_questions} (${outcome.score_percent}%). ${rewardMessage}`
    );
    result.hidden = false;
    recordCourseActivity();
    await loadStudentCoinBalance();
    await loadCourseLearningTasks(activeCourseUuid);
  });
  card.append(form);
}

async function startQuiz(task, card, hasEarnedCoins) {
  if (!signedInUserId) {
    showLearningStatus("Variantli testni topshirish uchun avval hisobga kiring.", true);
    showAuthGate();
    return;
  }
  const button = card.querySelector(".learning-task-action");
  button.disabled = true;
  let result;
  try {
    result = await window.maxEduSupabase
      .from("learning_questions")
      .select("id, prompt, options, sort_order")
      .eq("task_id", task.id)
      .order("sort_order");
  } catch (error) {
    console.error("Test savollarini yuklab bo‘lmadi:", error);
    showLearningStatus("Testni ochish uchun sahifani qayta yuklang.");
    button.disabled = false;
    return;
  }

  if (result.error) {
    console.error("Test savollarini yuklab bo‘lmadi:", result.error);
    showLearningStatus("Testni ochish uchun sahifani qayta yuklang.");
    button.disabled = false;
    return;
  }
  if (result.data.length === 0) {
    showLearningStatus("Bu test hozircha tayyor emas. Ustozga xabar bering.");
    button.disabled = false;
    return;
  }

  button.remove();
  renderQuizForm(task, result.data, card, hasEarnedCoins);
}

function renderLearningTask(task, submission, quizRewardEarned) {
  const card = document.createElement("article");
  const header = document.createElement("div");
  const copy = document.createElement("div");
  const tag = document.createElement("span");
  const title = document.createElement("h3");
  const description = document.createElement("p");
  const reward = document.createElement("span");
  const action = document.createElement("button");

  card.className = "learning-task-card";
  card.dataset.moduleName = task.module_name || "Umumiy";
  header.className = "learning-task-card-header";
  copy.className = "learning-task-copy";
  tag.className = "learning-task-tag";
  tag.textContent = task.task_type === "quiz"
    ? "Interaktiv test"
    : task.task_type === "text"
      ? "Matnli uy vazifasi"
      : "Uy vazifasi";
  title.textContent = task.title;
  description.textContent = task.description;
  reward.className = "learning-task-reward";
  reward.textContent = `● ${task.coin_reward} coin`;
  copy.append(tag, title, description);
  header.append(copy, reward);
  card.append(header);

  if (task.task_type === "quiz") {
    action.className = "learning-task-action";
    action.type = "button";
    action.textContent = "Testni boshlash";
    action.addEventListener("click", () => startQuiz(task, card, quizRewardEarned));
    card.append(action);
    if (quizRewardEarned) {
      card.classList.add("is-completed");
      const note = document.createElement("p");
      note.className = "learning-task-result";
      note.textContent = "Bu test uchun coin mukofotini olgansiz. Qayta mashq qilishingiz mumkin.";
      card.append(note);
    }
  } else {
    renderHomeworkForm(task, card, submission);
  }
  return card;
}

function recordCourseActivity() {
  const streakKey = `maxEduStreak:${signedInUserId || "guest"}`;
  localStorage.setItem(streakKey, String(Math.max(1, Number(localStorage.getItem(streakKey) || 0))));
}

function updateCourseProgressStats() {
  const taskCards = Array.from(document.querySelectorAll("#learning-task-list .learning-task-card"));
  const completedCards = taskCards.filter((card) => card.classList.contains("is-completed"));
  const coinCount = Number(learningCoinTotal?.textContent || 0);
  const xpValue = coinCount * 10 + completedCards.length * 20;
  const streakKey = `maxEduStreak:${signedInUserId || "guest"}`;
  const streak = Math.max(0, Number(localStorage.getItem(streakKey) || 0));

  const xp = document.querySelector("#course-xp-value");
  const coins = document.querySelector("#course-coin-value");
  const streakElement = document.querySelector("#course-streak-value");
  const completed = document.querySelector("#course-completed-value");
  if (xp) xp.textContent = `${xpValue} XP`;
  if (coins) coins.textContent = String(coinCount);
  if (streakElement) streakElement.textContent = `${streak} kun`;
  if (completed) completed.textContent = `${completedCards.length} / ${taskCards.length}`;
}

function updateMonthlyHomeworkProgress(tasks, submissionByTask) {
  const now = new Date();
  const monthTasks = tasks.filter((task) => {
    if (!["homework", "text"].includes(task.task_type) || !task.created_at) {
      return false;
    }
    const assignedAt = new Date(task.created_at);
    return assignedAt.getFullYear() === now.getFullYear()
      && assignedAt.getMonth() === now.getMonth();
  });
  const completedCount = monthTasks.filter(
    (task) => submissionByTask.get(task.id)?.status === "approved"
  ).length;
  const percent = monthTasks.length
    ? Math.floor((completedCount / monthTasks.length) * 100)
    : 0;
  const monthName = [
    "yanvar", "fevral", "mart", "aprel", "may", "iyun",
    "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"
  ][now.getMonth()];
  const monthLabel = `${monthName} ${now.getFullYear()}`;

  monthlyHomeworkValue.textContent = monthTasks.length ? `${percent}%` : "—";
  monthlyHomeworkLabel.textContent = monthTasks.length
    ? `${monthLabel}: ${completedCount} / ${monthTasks.length} tasdiqlandi`
    : `${monthLabel}: admin hali vazifa bermagan`;
}

function scheduleMonthlyHomeworkRefresh(courseUuid) {
  if (monthlyHomeworkRefreshTimeout !== null) {
    window.clearTimeout(monthlyHomeworkRefreshTimeout);
  }
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const delay = Math.max(
    1000,
    Math.min(nextMonth.getTime() - now.getTime() + 1000, 2147483647)
  );
  monthlyHomeworkRefreshTimeout = window.setTimeout(() => {
    if (new Date() >= nextMonth) {
      if (activeCourseUuid === courseUuid) {
        loadCourseLearningTasks(courseUuid);
      }
      return;
    }
    scheduleMonthlyHomeworkRefresh(courseUuid);
  }, delay);
}

function setCourseTaskCategory(category) {
  const cards = Array.from(document.querySelectorAll("#learning-task-list .learning-task-card"));
  const path = document.querySelector(".learning-course-layout");
  const taskList = document.querySelector("#learning-task-list");

  if (category === "learn") {
    path.hidden = false;
  }

  cards.forEach((card) => {
    const tag = card.querySelector(".learning-task-tag")?.textContent || "";
    let visible = true;
    if (category === "quiz") visible = tag.includes("Test");
    if (category === "homework") visible = tag.includes("vazifa");
    if (category === "results") visible = card.classList.contains("is-completed");
    card.hidden = !visible;
  });

  document.querySelectorAll("#learning-task-list .learning-module-heading").forEach((heading) => {
    heading.hidden = !cards.some(
      (card) => card.dataset.moduleName === heading.dataset.moduleName && !card.hidden
    );
  });

  if (category === "results") {
    if (taskList) taskList.dataset.mode = "results";
    showLearningStatus(
      cards.length
        ? `${cards.filter((card) => card.classList.contains("is-completed")).length} ta vazifa bajarildi.`
        : "Natija hozircha yo‘q."
    );
  } else if (taskList) {
    taskList.dataset.mode = category;
  }
  updateCourseProgressStats();
}

function renderCourseLearningPath(tasks, submissionByTask = new Map(), rewardedQuizIds = new Set()) {
  const path = document.querySelector("#learning-path");
  const unitTitle = document.querySelector("#learning-unit-title");
  if (!path) return;

  const courseTitle = detailTitle?.textContent?.trim() || "Asosiy bosqichlar";
  unitTitle.textContent = `${courseTitle} — 1-bo‘lim`;

  const taskComplete = (task) => {
    if (!task) return false;
    if (task.task_type === "quiz") {
      return rewardedQuizIds.has(task.id);
    }
    const submission = submissionByTask.get(task.id);
    return submission?.status === "approved";
  };

  const quizTask = tasks.find((task) => task.task_type === "quiz");
  const homeworkTask = tasks.find((task) => ["homework", "text"].includes(task.task_type));
  const completed = [
    true,
    taskComplete(tasks[0]),
    taskComplete(quizTask),
    taskComplete(homeworkTask),
    tasks.length > 0 && tasks.every(taskComplete)
  ];

  let firstIncomplete = completed.findIndex((state) => !state);
  if (firstIncomplete < 0) firstIncomplete = completed.length - 1;

  const stages = [
    { title: "Kirish", subtitle: "Bosqich bilan tanishing", icon: "★" },
    { title: tasks[0]?.title || "Birlamchi dars", subtitle: "Birinchi mashq", icon: "1" },
    { title: "Mashq", subtitle: quizTask ? "Interaktiv test" : "Mashq bosqichi", icon: "✓" },
    { title: "Uy vazifasi", subtitle: homeworkTask ? "Javob yuboring" : "Uyga vazifa", icon: "⌂" },
    { title: "Yakuniy test", subtitle: "Bo‘limni tugallang", icon: "🏆" }
  ];

  path.replaceChildren();
  stages.forEach((stage, index) => {
    let state = index < firstIncomplete
      ? "complete"
      : index === firstIncomplete
        ? "current"
        : "locked";
    if (completed[index]) state = "complete";

    const step = document.createElement("button");
    step.type = "button";
    step.className = `learning-path-step is-${state}`;
    if (completed[index] && index !== firstIncomplete) {
      step.className = "learning-path-step is-complete";
    }

    const node = document.createElement("span");
    node.className = "learning-path-node";
    node.textContent = completed[index] ? "✓" : state === "locked" ? "🔒" : stage.icon;
    const copy = document.createElement("span");
    copy.className = "learning-path-copy";
    const title = document.createElement("strong");
    title.textContent = stage.title;
    const subtitle = document.createElement("small");
    subtitle.textContent = stage.subtitle;
    copy.append(title, subtitle);
    step.append(node, copy);

    step.addEventListener("click", () => {
      if (step.classList.contains("is-locked")) {
        showLearningStatus("Avval oldingi bosqichni tugallang.", true);
        return;
      }
      learningTaskList.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstCard = learningTaskList.querySelector(".learning-task-card");
      if (firstCard) {
        firstCard.classList.add("learning-task-card-highlight");
        window.setTimeout(() => firstCard.classList.remove("learning-task-card-highlight"), 900);
      }
    });
    path.append(step);
  });

  const completedCount = completed.filter(Boolean).length;
  const questBar = document.querySelector("#learning-quest-bar");
  const questText = document.querySelector("#learning-quest-text");
  const xpBar = document.querySelector("#learning-xp-bar");
  const xpText = document.querySelector("#learning-xp-text");
  const taskProgress = completedCount > 0 ? 1 : 0;
  const coinCount = Number(learningCoinTotal?.textContent || 0);
  if (questBar) questBar.style.width = `${taskProgress * 100}%`;
  if (questText) questText.textContent = `${taskProgress} / 1`;
  if (xpBar) xpBar.style.width = `${Math.min(100, (coinCount / 5) * 100)}%`;
  if (xpText) xpText.textContent = `${Math.min(coinCount, 5)} / 5 coin`;
}

function getDefaultCourseTasks(courseTitle) {
  const title = String(courseTitle || detailTitle.textContent || "").trim();
  const slug = title
    .toLocaleLowerCase()
    .replace(/[^a-z0-9а-яёўқғҳ\-\s]/gi, "")
    .trim()
    .replace(/\s+/g, "-") || "course";
  return [{
    id: `daily-${slug}`,
    task_type: "quiz",
    title: `${title || "Fan"} — kundalik mashq`,
    description: "Qisqa interaktiv testni bajaring.",
    coin_reward: 5
  }];
}

function renderDefaultTask(task) {
  const card = document.createElement("article");
  const header = document.createElement("div");
  const copy = document.createElement("div");
  const tag = document.createElement("span");
  const title = document.createElement("h3");
  const description = document.createElement("p");
  const reward = document.createElement("span");
  const form = document.createElement("form");
  const question = document.createElement("fieldset");
  const legend = document.createElement("legend");
  const label = document.createElement("label");
  const input = document.createElement("input");
  const submit = document.createElement("button");
  const storageKey = `maxEduDefaultTask:${signedInUserId}:${task.id}`;

  card.className = "learning-task-card";
  card.dataset.taskId = task.id;
  header.className = "learning-task-card-header";
  copy.className = "learning-task-copy";
  tag.className = "learning-task-tag";
  tag.textContent = "Interaktiv test";
  title.textContent = task.title;
  description.textContent = task.description;
  reward.className = "learning-task-reward";
  reward.textContent = `● ${task.coin_reward} coin`;
  copy.append(tag, title, description);
  header.append(copy, reward);
  card.append(header);

  if (localStorage.getItem(storageKey)) {
    card.classList.add("is-completed");
    const result = document.createElement("p");
    result.className = "learning-task-result";
    result.textContent = "Vazifa bajarildi.";
    card.append(result);
    return card;
  }

  form.className = "learning-quiz-form";
  legend.textContent = "Bu fan uchun 1-mashqni bajardingizmi?";
  input.type = "radio";
  input.name = task.id;
  input.value = "yes";
  input.required = true;
  label.append(input, " Ha, mashqni bajaraman");
  question.append(legend, label);
  submit.type = "submit";
  submit.className = "learning-task-action";
  submit.textContent = "Testni yakunlash";
  form.append(question, submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    localStorage.setItem(storageKey, "completed");
    recordCourseActivity();
    const fallbackTasks = getDefaultCourseTasks(detailTitle.textContent);
    learningTaskList.replaceChildren(...fallbackTasks.map(renderDefaultTask));
    renderCourseLearningPath(fallbackTasks);
    updateCourseProgressStats();
    showLearningStatus(`Ajoyib! Mashq yakunlandi. +${task.coin_reward} coin yutuqi qo‘llanadi.`);
  });
  card.append(form);
  return card;
}

async function loadCourseLessonFile(courseUuid) {
  courseLessonLink.hidden = true;
  courseLessonStatus.textContent = "";
  if (!window.maxEduSupabase || !courseUuid) {
    return;
  }

  let result;
  try {
    result = await window.maxEduSupabase
      .from("course_lessons")
      .select("file_name, file_path")
      .eq("course_id", courseUuid)
      .maybeSingle();
  } catch (error) {
    console.error("Fan dars faylini yuklab bo‘lmadi:", error);
    courseLessonStatus.textContent = "Dars faylini yuklashda tarmoq xatosi yuz berdi.";
    return;
  }
  if (result.error) {
    console.error("Fan dars faylini yuklab bo‘lmadi:", result.error);
    courseLessonStatus.textContent = `Dars faylini yuklab bo‘lmadi: ${result.error.message}`;
    return;
  }
  if (!result.data) {
    return;
  }

  courseLessonLink.href = window.maxEduSupabase.storage
    .from("max-edu-lessons")
    .getPublicUrl(result.data.file_path).data.publicUrl;
  courseLessonLink.textContent = `Darsni ochish: ${result.data.file_name}`;
  courseLessonLink.hidden = false;
}

async function loadCourseLearningTasks(courseUuid) {
  learningTaskList.replaceChildren();
  learningCoinBalanceBox.hidden = !signedInUserId;
  monthlyHomeworkValue.textContent = "—";
  monthlyHomeworkLabel.textContent = "Oylik foiz yuklanmoqda";
  await loadCourseLessonFile(courseUuid);
  if (!courseUuid) {
    showLearningStatus("Bu fan Supabase bilan bog‘lanmagan. Administrator kurs jadvalini tekshirsin.", true);
    return;
  }
  if (!window.maxEduSupabase) {
    monthlyHomeworkLabel.textContent = "Foizni ko‘rish uchun hisobga kiring";
    showLearningStatus("Vazifalarni yuklash uchun Supabase ulanmagan.");
    return;
  }

  showLearningStatus("Darslar yuklanmoqda…");
  let taskResult;
  try {
    taskResult = await window.maxEduSupabase
      .from("learning_tasks")
      .select("id, group_id, task_type, title, description, module_name, coin_reward, created_at")
      .eq("course_id", courseUuid)
      .eq("is_published", true)
      .order("sort_order");
  } catch (error) {
    console.error("Fan vazifalarini yuklab bo‘lmadi:", error);
    showLearningStatus("Vazifalarni yuklashda tarmoq xatosi yuz berdi.", true);
    return;
  }

  if (taskResult.error) {
    console.error("Fan vazifalarini yuklab bo‘lmadi:", taskResult.error);
    showLearningStatus(
      taskResult.error.code === "PGRST205"
        ? "Darslar bazasi sozlanmagan. Administrator Supabase’da supabase-schema.sql faylini ishga tushirsin."
        : `Vazifalarni yuklab bo‘lmadi: ${taskResult.error.message}`,
      true
    );
    return;
  }
  const taskRows = taskResult.data || [];
  const assignedGroupIds = [...new Set(
    taskRows.map((task) => task.group_id).filter(Boolean)
  )];
  const groupAccess = new Map();
  if (signedInUserId && assignedGroupIds.length > 0) {
    let accessResults;
    try {
      accessResults = await Promise.all(assignedGroupIds.map(async (groupId) => ({
        groupId,
        result: await window.maxEduSupabase.rpc("can_access_learning_group", {
          p_group_id: groupId
        })
      })));
    } catch (error) {
      console.error("Guruh vazifalariga ruxsatni tekshirib bo‘lmadi:", error);
      showLearningStatus("Vazifalar ro‘yxatini yangilash uchun sahifani qayta oching.");
      return;
    }

    const failedAccess = accessResults.find(({ result }) => result.error);
    if (failedAccess) {
      console.error("Guruh vazifalariga ruxsatni tekshirib bo‘lmadi:", failedAccess.result.error);
      showLearningStatus("Vazifalar ro‘yxatini yangilash uchun sahifani qayta oching.");
      return;
    }
    accessResults.forEach(({ groupId, result }) => {
      groupAccess.set(groupId, result.data === true);
    });
  }

  const tasks = taskRows.filter((task) =>
    !task.group_id || groupAccess.get(task.group_id) === true
  );
  if (!tasks || tasks.length === 0) {
    learningTaskList.replaceChildren();
    renderCourseLearningPath([]);
    updateMonthlyHomeworkProgress([], new Map());
    scheduleMonthlyHomeworkRefresh(courseUuid);
    updateCourseProgressStats();
    showLearningStatus("Sizga hali vazifa biriktirilmagan.");
    return;
  }

  const taskIds = tasks.map((task) => task.id);
  let submissions = [];
  let earnedRewards = [];
  if (signedInUserId && taskIds.length > 0) {
    let submissionResult;
    let rewardResult;
    try {
      [submissionResult, rewardResult] = await Promise.all([
        window.maxEduSupabase
          .from("homework_submissions")
          .select("task_id, status, feedback")
          .eq("user_id", signedInUserId)
          .in("task_id", taskIds),
        window.maxEduSupabase
          .from("student_coin_transactions")
          .select("task_id, reason")
          .eq("user_id", signedInUserId)
          .in("task_id", taskIds)
      ]);
    } catch (error) {
      console.error("O‘quvchi vazifa holatini yuklab bo‘lmadi:", error);
      showLearningStatus("Vazifa holatini yuklashda tarmoq xatosi yuz berdi.", true);
      return;
    }

    if (submissionResult.error || rewardResult.error) {
      const error = submissionResult.error || rewardResult.error;
      console.error("O‘quvchi vazifa holatini yuklab bo‘lmadi:", error);
      showLearningStatus(`Vazifa holatini yuklab bo‘lmadi: ${error.message}`, true);
      return;
    }
    submissions = submissionResult.data;
    earnedRewards = rewardResult.data;
  }

  await loadStudentCoinBalance();
  const submissionByTask = new Map(submissions.map((submission) => [submission.task_id, submission]));
  updateMonthlyHomeworkProgress(tasks, submissionByTask);
  scheduleMonthlyHomeworkRefresh(courseUuid);
  const rewardedQuizIds = new Set(
    earnedRewards.filter((reward) => reward.reason === "quiz_pass").map((reward) => reward.task_id)
  );
  renderCourseLearningPath(tasks, submissionByTask, rewardedQuizIds);
  const tasksByModule = new Map();
  tasks.forEach((task) => {
    const moduleName = task.module_name || "Umumiy";
    if (!tasksByModule.has(moduleName)) {
      tasksByModule.set(moduleName, []);
    }
    tasksByModule.get(moduleName).push(task);
  });
  tasksByModule.forEach((moduleTasks, moduleName) => {
    const heading = document.createElement("h3");
    heading.className = "learning-module-heading";
    heading.dataset.moduleName = moduleName;
    heading.textContent = moduleName;
    learningTaskList.append(heading);
    moduleTasks.forEach((task) => {
      learningTaskList.append(
        renderLearningTask(task, submissionByTask.get(task.id), rewardedQuizIds.has(task.id))
      );
    });
  });
  updateCourseProgressStats();
  showLearningStatus(tasks.length ? "" : "Bu fan uchun hozircha dars yoki uy vazifasi qo‘shilmagan.");
}

function renderPublicReviews(reviews) {
  reviewsList.replaceChildren();
  reviewsEmpty.hidden = reviews.length > 0;

  reviews.forEach((review) => {
    const card = document.createElement("article");
    const header = document.createElement("div");
    const authorWrap = document.createElement("div");
    const name = document.createElement("h4");
    const date = document.createElement("time");
    const stars = document.createElement("span");
    const message = document.createElement("p");
    const rating = Number(review.rating);
    const createdAt = new Date(review.created_at);

    card.className = "review-card";
    header.className = "review-card-header";
    name.className = "review-name";
    name.textContent = review.author_name;
    date.className = "review-date";
    if (!Number.isNaN(createdAt.getTime())) {
      date.dateTime = createdAt.toISOString();
      date.textContent = createdAt.toLocaleDateString("uz-UZ");
    }
    stars.className = "review-stars";
    stars.textContent = `${"★".repeat(rating)}${"☆".repeat(5 - rating)}`;
    stars.setAttribute("aria-label", `${rating} yulduz 5 dan`);
    message.className = "review-message";
    message.textContent = review.message;
    authorWrap.append(name, date);
    header.append(authorWrap, stars);
    card.append(header, message);
    reviewsList.append(card);
  });
}

async function loadPublicReviews() {
  if (!window.maxEduSupabase) {
    showReviewsStatus("Fikrlar bo‘limi ma’lumotlar bazasi sozlangach ishlaydi.", false);
    return;
  }

  let result;
  try {
    result = await window.maxEduSupabase
      .from("reviews")
      .select("author_name, rating, message, created_at")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(6);
  } catch (error) {
    console.error("Tasdiqlangan fikrlarni yuklab bo‘lmadi:", error);
    showReviewsStatus("Fikrlarni yuklashda muammo yuz berdi. Keyinroq qayta urinib ko‘ring.", true);
    return;
  }

  if (result.error) {
    if (result.error.code === "PGRST205") {
      showReviewsStatus(
        "Fikrlar bo‘limi sozlanmagan. Administrator Supabase SQL Editor’da supabase-schema.sql faylini bajarishi kerak.",
        false
      );
      return;
    }

    console.error("Tasdiqlangan fikrlarni yuklab bo‘lmadi:", result.error);
    showReviewsStatus("Fikrlarni yuklashda muammo yuz berdi. Keyinroq qayta urinib ko‘ring.", true);
    return;
  }

  showReviewsStatus("", false);
  renderPublicReviews(result.data || []);
}

function showDefaultCourses() {
  courseCards.forEach((card) => {
    card.dataset.published = "true";
    card.dataset.ready = "true";
    card.setAttribute("aria-disabled", "false");
    card.tabIndex = 0;
  });
  searchInput.disabled = false;
  searchToggle.disabled = false;
  applyCourseFilter(document.querySelector(".category-filter.is-selected").dataset.filter);
  updateSearchResults();
}

function applyCourseFilter(selectedCategory) {
  courseCards.forEach((card) => {
    card.hidden =
      card.dataset.published !== "true" ||
      (selectedCategory !== "all" && card.dataset.category !== selectedCategory);
  });
}

categoryFilters.forEach((filter) => {
  filter.addEventListener("click", () => {
    const selectedCategory = filter.dataset.filter;

    categoryFilters.forEach((button) => {
      const isSelected = button === filter;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });

    applyCourseFilter(selectedCategory);
  });
});

function makeSearchEntries() {
  const imageStyles = {
    "math-icon": ["#eff3ff", "#315efb"],
    "english-icon": ["#fff5e9", "#ed8a24"],
    "biology-icon": ["#eaf8f1", "#24976a"],
    "russian-icon": ["#f4edff", "#8a54d6"],
    "preschool-icon": ["#fff0f4", "#e85c83"]
  };

  return courseCards.map((card) => {
    const title = card.querySelector("h2").textContent.trim();
    const category = card.querySelector(".course-category").textContent.trim();
    const iconElement = card.querySelector(".course-icon");
    const icon = iconElement.textContent.trim().replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;"
    })[character]);
    const iconClass = Array.from(iconElement.classList).find((name) => validIconClasses.has(name));
    const imageStyle = imageStyles[iconClass];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${imageStyle[0]}"/><text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-size="${icon.length > 1 ? 20 : 32}" font-weight="700" fill="${imageStyle[1]}">${icon}</text></svg>`;
    const item = document.createElement("li");
    const button = document.createElement("button");
    const image = document.createElement("img");
    const copy = document.createElement("span");
    const name = document.createElement("span");
    const categoryName = document.createElement("span");

    button.className = "search-result";
    button.type = "button";
    image.className = "search-result-image";
    image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
    image.alt = "";
    copy.className = "search-result-copy";
    name.className = "search-result-name";
    name.textContent = title;
    categoryName.className = "search-result-category";
    categoryName.textContent = category;
    copy.append(name, categoryName);
    button.append(image, copy);
    item.append(button);
    searchResults.append(item);

    button.addEventListener("click", () => {
      if (card.dataset.ready !== "true") {
        return;
      }

      document.querySelector('.category-filter[data-filter="all"]').click();
      closeSearch();
      openCourseDetails(card);
    });

    return { card, item, name, categoryName };
  });
}

const searchEntries = makeSearchEntries();

function updateSearchResults() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  searchEntries.forEach(({ card, item, name, categoryName }) => {
    const matches =
      card.dataset.published === "true" &&
      `${name.textContent} ${categoryName.textContent}`.toLocaleLowerCase().includes(query);
    item.hidden = !matches;
    if (matches) {
      visibleCount += 1;
    }
  });

  searchEmpty.hidden = visibleCount > 0;
}

function openSearch() {
  headerSearch.classList.add("is-open");
  searchPanel.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
  searchToggle.setAttribute("aria-expanded", "true");
  updateSearchResults();
}

function closeSearch() {
  headerSearch.classList.remove("is-open");
  searchPanel.hidden = true;
  searchInput.setAttribute("aria-expanded", "false");
  searchToggle.setAttribute("aria-expanded", "false");
  searchInput.blur();
}

searchInput.addEventListener("focus", openSearch);
searchInput.addEventListener("input", updateSearchResults);
searchToggle.addEventListener("click", () => {
  const isOpen = headerSearch.classList.contains("is-open");
  if (isOpen && window.matchMedia("(max-width: 720px)").matches) {
    closeSearch();
    return;
  }

  openSearch();
  searchInput.focus();
});

document.addEventListener("click", (event) => {
  if (!headerSearch.contains(event.target)) {
    closeSearch();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && headerSearch.classList.contains("is-open")) {
    closeSearch();
    searchToggle.focus();
  }
});

async function checkAdminRole() {
  const client = window.maxEduSupabase;
  const { data, error } = await client.auth.getSession();
  if (error) {
    console.error("Supabase Auth foydalanuvchisini tekshirib bo‘lmadi:", error);
    return;
  }

  if (!data.session) {
    return;
  }

  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("role")
    .eq("id", data.session.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Admin rolini tekshirib bo‘lmadi:", profileError);
    return;
  }

  isAdmin = profile?.role === "admin";
}

async function loadPublishedCourses() {
  if (!window.maxEduSupabase) {
    showDefaultCourses();
    showCourseStatus("Barcha fanlar standart ro‘yxatdan ko‘rsatildi.", false);
    return;
  }

  showCourseStatus("Fanlar yuklanmoqda…", false);

  let result;
  try {
    result = await window.maxEduSupabase
      .from("courses")
      .select("id, slug, title, price_uzs")
      .eq("is_published", true)
      .order("sort_order");
  } catch (error) {
    console.error("Fanlarni Supabase’dan yuklab bo‘lmadi:", error);
    showDefaultCourses();
    showCourseStatus("Barcha fanlar standart ro‘yxatdan ko‘rsatildi.", false);
    return;
  }

  if (result.error) {
    console.error("Fanlarni Supabase’dan yuklab bo‘lmadi:", result.error);
    showDefaultCourses();
    showCourseStatus("Barcha fanlar standart ro‘yxatdan ko‘rsatildi.", false);
    return;
  }

  const coursesBySlug = new Map();
  result.data.forEach((course) => {
    coursesBySlug.set(course.slug, course);
    (courseSlugAliases[course.slug] || []).forEach((slug) => coursesBySlug.set(slug, course));
    const title = String(course.title || "").trim().toLocaleLowerCase();
    (courseTitleAliases[title] || []).forEach((slug) => coursesBySlug.set(slug, course));
  });

  courseCards.forEach((card) => {
    const course = coursesBySlug.get(card.dataset.courseId);
    if (!course) {
      return;
    }

    card.dataset.courseUuid = course.id;
    card.dataset.coursePriceUzs = String(Number(course.price_uzs) || 350000);
  });

  showDefaultCourses();
  if (result.data.length === 0) {
    showCourseStatus("Barcha fanlar standart ro‘yxatdan ko‘rsatildi.", false);
    return;
  }

  applyCourseFilter(document.querySelector(".category-filter.is-selected").dataset.filter);
  updateSearchResults();
  showCourseStatus("", false);

  try {
    await checkAdminRole();
  } catch (error) {
    console.error("Admin rolini tekshirishda xato:", error);
  }
}

async function loadTeachers(courseUuid) {
  teacherList.replaceChildren();
  noTeachers.hidden = true;
  showTeacherStatus("Ustozlar yuklanmoqda…", false);

  let result;
  try {
    result = await window.maxEduSupabase
      .from("teachers")
      .select("id, full_name, description, photo_url")
      .eq("course_id", courseUuid)
      .eq("is_active", true)
      .order("sort_order");
  } catch (error) {
    console.error("Ustozlarni Supabase’dan yuklab bo‘lmadi:", error);
    showTeacherStatus("Ustozlarni yuklashda tarmoq xatosi yuz berdi.", true);
    return false;
  }

  if (result.error) {
    console.error("Ustozlarni Supabase’dan yuklab bo‘lmadi:", result.error);
    showTeacherStatus(`Ustozlarni yuklab bo‘lmadi: ${result.error.message}`, true);
    return false;
  }

  showTeacherStatus("", false);
  noTeachers.hidden = result.data.length > 0;
  nextTeacherSortOrder = result.data.length;
  result.data.forEach((teacher) => {
    const card = document.createElement("article");
    const avatarWrap = document.createElement("div");
    const initials = document.createElement("span");
    const copy = document.createElement("div");
    const name = document.createElement("h3");
    const description = document.createElement("p");

    card.className = "teacher-card";
    avatarWrap.className = "teacher-avatar-wrap";
    initials.className = "teacher-avatar";
    initials.textContent = teacher.full_name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toLocaleUpperCase();
    avatarWrap.append(initials);

    if (teacher.photo_url) {
      const photo = document.createElement("img");
      photo.className = "teacher-photo";
      photo.src = teacher.photo_url;
      photo.alt = teacher.full_name;
      photo.loading = "lazy";
      photo.referrerPolicy = "no-referrer";
      photo.addEventListener("error", () => {
        photo.hidden = true;
      });
      avatarWrap.append(photo);
    }

    copy.className = "teacher-card-copy";
    name.className = "teacher-card-name";
    name.textContent = teacher.full_name;
    description.className = "teacher-card-description";
    description.textContent = teacher.description || "MAX EDU ustozlari";
    copy.append(name, description);
    card.append(avatarWrap, copy);
    teacherList.append(card);
  });
  return true;
}

function openCourseDetails(card) {
  if (card.dataset.ready !== "true") {
    return;
  }

  document.querySelectorAll(".course-category-tab").forEach((tab) => {
    const active = tab.dataset.courseCategory === "all";
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  activeCourseCard = card;
  activeCourseUuid = card.dataset.courseUuid || "";
  activeCoursePriceUzs = Number(card.dataset.coursePriceUzs) || 350000;
  coursePriceLabel.textContent = formatPrice(activeCoursePriceUzs);
  coursePaymentForm.reset();
  showCoursePaymentStatus("", false);
  detailTitle.textContent = card.querySelector("h2").textContent.trim();
  detailCategory.textContent = card.querySelector(".course-category").textContent.trim();
  detailDescription.textContent = card.querySelector("p").textContent.trim();
  showTeacherStatus("", false);
  if (window.maxEduSupabase && activeCourseUuid) {
    loadTeachers(activeCourseUuid);
  } else {
    teacherList.replaceChildren();
    noTeachers.textContent = "Ustozlar ro‘yxati hozircha mavjud emas.";
    noTeachers.hidden = false;
  }
  loadCourseLearningTasks(activeCourseUuid);
  coursesSection.hidden = true;
  reviewsSection.hidden = true;
  courseDetail.hidden = false;
  detailTitle.focus({ preventScroll: true });
  courseDetail.scrollIntoView({ behavior: "smooth", block: "start" });
}

courseCards.forEach((card) => {
  card.setAttribute("aria-disabled", "false");
  card.tabIndex = 0;
  card.addEventListener("click", () => openCourseDetails(card));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCourseDetails(card);
    }
  });
});

document.querySelectorAll(".course-category-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".course-category-tab").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    setCourseTaskCategory(tab.dataset.courseCategory);
  });
});

detailBack.addEventListener("click", () => {
  courseDetail.hidden = true;
  coursesSection.hidden = false;
  reviewsSection.hidden = false;
  coursePaymentForm.reset();
  showCoursePaymentStatus("", false);
  document.querySelector('.category-filter[data-filter="all"]').click();
  if (activeCourseCard) {
    activeCourseCard.focus({ preventScroll: true });
  }
  coursesSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector(".learning-unit-back")?.addEventListener("click", () => {
  detailBack.click();
});

document.querySelector("#learning-guide-button")?.addEventListener("click", () => {
  showLearningStatus("Bosqichlarni tartib bilan bajaring: kirish, dars, mashq, uy vazifasi va yakuniy test.");
});

coursePaymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const studentName = paymentStudentName.value.trim();
  const phone = paymentStudentPhone.value.trim();
  const normalizedPhone = phone.replace(/[\s()-]/g, "");

  showCoursePaymentStatus("", false);
  if (!activeCourseUuid) {
    showCoursePaymentStatus("To‘lov xizmati hozircha sozlanmagan. Keyinroq urinib ko‘ring.", true);
    return;
  }
  if (!studentName || !/^\+?\d{9,15}$/.test(normalizedPhone)) {
    showCoursePaymentStatus("O‘quvchining ismini va to‘g‘ri telefon raqamini kiriting.", true);
    return;
  }
  if (!window.maxEduSupabase?.functions) {
    showCoursePaymentStatus("Supabase ulanishi mavjud emas. To‘lovni boshlash imkoni yo‘q.", true);
    return;
  }

  coursePaymentButton.disabled = true;
  let result;
  try {
    result = await window.maxEduSupabase.functions.invoke("create-click-payment", {
      body: {
        courseId: activeCourseUuid,
        studentName,
        phone
      }
    });
  } catch (error) {
    console.error("CLICK to‘lovini boshlashda tarmoq xatosi:", error);
    showCoursePaymentStatus("To‘lovni boshlashda tarmoq xatosi yuz berdi. Qayta urinib ko‘ring.", true);
    coursePaymentButton.disabled = false;
    return;
  }
  coursePaymentButton.disabled = false;

  if (result.error) {
    console.error("CLICK to‘lovini boshlashda xato:", result.error);
    showCoursePaymentStatus(
      "CLICK to‘lovi hozircha sozlanmagan yoki vaqtincha ishlamayapti. Administrator bilan bog‘laning.",
      true
    );
    return;
  }

  let checkoutUrl;
  try {
    checkoutUrl = new URL(result.data?.checkoutUrl);
  } catch (error) {
    if (error instanceof TypeError) {
      showCoursePaymentStatus("CLICK to‘lov havolasi noto‘g‘ri qaytdi. Keyinroq qayta urinib ko‘ring.", true);
      return;
    }
    throw error;
  }

  if (checkoutUrl.origin !== "https://my.click.uz") {
    showCoursePaymentStatus("CLICK to‘lov havolasi tasdiqlanmadi.", true);
    return;
  }

  window.location.assign(checkoutUrl.href);
});

async function checkClickPaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  const orderToken = params.get("click_payment");
  if (!orderToken) {
    return;
  }

  clickPaymentReturn.hidden = false;
  clickPaymentReturn.textContent = "CLICK to‘lov holati tekshirilmoqda…";
  if (!window.maxEduSupabase?.functions) {
    clickPaymentReturn.textContent = "To‘lov yuborildi. Holatni tekshirish uchun sayt ma’lumotlar bazasiga ulanishi kerak.";
    return;
  }

  let result;
  try {
    result = await window.maxEduSupabase.functions.invoke("check-click-payment", {
      body: { orderToken }
    });
  } catch (error) {
    console.error("CLICK to‘lov holatini tekshirib bo‘lmadi:", error);
    clickPaymentReturn.textContent = "To‘lov holatini hozir tekshirib bo‘lmadi. Bir ozdan so‘ng sahifani yangilang.";
    return;
  }

  if (result.error) {
    console.error("CLICK to‘lov holatini tekshirib bo‘lmadi:", result.error);
    clickPaymentReturn.textContent = "To‘lov holatini hozir tekshirib bo‘lmadi. Bir ozdan so‘ng sahifani yangilang.";
    return;
  }

  if (result.data?.status === "paid") {
    clickPaymentReturn.textContent = "To‘lovingiz CLICK tomonidan tasdiqlandi. Rahmat!";
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
  } else if (result.data?.status === "cancelled") {
    clickPaymentReturn.textContent = "To‘lov yakunlanmadi. Kurs sahifasidan qayta urinib ko‘rishingiz mumkin.";
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
  } else {
    clickPaymentReturn.textContent = "To‘lov CLICK tomonidan tasdiqlanishi kutilmoqda. Bir ozdan so‘ng sahifani yangilang.";
  }
}

reviewForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const authorName = reviewNameInput.value.trim();
  const message = reviewMessageInput.value.trim();
  const rating = Number(reviewRatingInput.value);
  const submitButton = reviewForm.querySelector('button[type="submit"]');

  showReviewStatus("", false);
  if (!authorName || authorName.length > 80 || message.length < 10 || message.length > 600 || rating < 1 || rating > 5) {
    showReviewStatus("Ism, 1–5 baho va kamida 10 belgidan iborat fikr kiriting.", true);
    return;
  }
  if (!window.maxEduSupabase) {
    showReviewStatus("Fikr yuborish hozircha mavjud emas. Ma’lumotlar bazasi sozlanmagan.", true);
    return;
  }

  submitButton.disabled = true;
  let result;
  try {
    result = await window.maxEduSupabase.from("reviews").insert({
      author_name: authorName,
      rating,
      message
    });
  } catch (error) {
    console.error("Fikrni yuborib bo‘lmadi:", error);
    showReviewStatus("Fikr yuborilmadi. Internet ulanishini tekshirib qayta urinib ko‘ring.", true);
    submitButton.disabled = false;
    return;
  }
  submitButton.disabled = false;

  if (result.error) {
    if (result.error.code === "PGRST205") {
      showReviewStatus("Fikrlar bo‘limi sozlanmagan. Sayt administratori Supabase SQL Editor’da supabase-schema.sql faylini bajarishi kerak.", true);
    } else {
      console.error("Fikrni yuborib bo‘lmadi:", result.error);
      showReviewStatus("Fikr yuborilmadi. Ruxsat sozlamalarini tekshirib, keyinroq qayta urinib ko‘ring.", true);
    }
    return;
  }

  reviewForm.reset();
  showReviewStatus("Fikringiz yuborildi. Tasdiqlangach saytda ko‘rinadi.", false);
});

loadPublicReviews();
loadSiteContent().catch((error) => {
  console.error("Landing sahifa matnlarini yuklab bo‘lmadi:", error);
});
checkClickPaymentReturn();
initializeAuthGate().catch((error) => {
  console.error("Hisob sessiyasini tekshirib bo‘lmadi:", error);
  showAuthGate();
  showAuthStatus(authLoginStatus, "Sessiyani tekshirib bo‘lmadi. Qayta urinib ko‘ring.");
});
loadPublishedCourses().catch((error) => {
  console.error("Kurslarni yuklashda kutilmagan xato:", error);
  showDefaultCourses();
  showCourseStatus("Barcha fanlar standart ro‘yxatdan ko‘rsatildi.", false);
});

const maxAiToggle = document.querySelector("#max-ai-toggle");
const maxAiPanel = document.querySelector("#max-ai-panel");
const maxAiClose = document.querySelector("#max-ai-close");
const maxAiForm = document.querySelector("#max-ai-form");
const maxAiInput = document.querySelector("#max-ai-input");
const maxAiMessages = document.querySelector("#max-ai-messages");

function setMaxAiOpen(open) {
  maxAiPanel.hidden = !open;
  maxAiToggle.setAttribute("aria-expanded", String(open));
  if (open) {
    maxAiInput.focus();
  }
}

function addMaxAiMessage(message, fromUser = false) {
  const item = document.createElement("p");
  item.className = `max-ai-message${fromUser ? " is-user" : ""}`;
  item.textContent = message;
  maxAiMessages.append(item);
  maxAiMessages.scrollTop = maxAiMessages.scrollHeight;
}

function getLocalMaxAiAnswer(question) {
  const text = question.toLocaleLowerCase();
  if (text.includes("narx") || text.includes("tolov") || text.includes("to'lov") || text.includes("стоим")) {
    return "Barcha kurslar uchun hozirgi narx — 350 000 so‘m. To‘lov xavfsiz CLICK tizimi orqali olinadi.";
  }
  if (text.includes("uy vazifa") || text.includes("vazifa") || text.includes("домаш")) {
    return "Har bir fan ichida kamida bitta uy vazifasi mavjud: kursni oching, “Darslar va uy vazifalari” bo‘limiga o‘ting va topshirishingiz mumkin.";
  }
  if (text.includes("holat") || text.includes("xato") || text.includes("ishlay") || text.includes("tekshir")) {
    return "Nazoratchi kurs narxlari, to‘lov maydoni, kirish tugmalari va asosiy sahifa elementlarini tekshiradi. Xato topilsa, mumkin bo‘lgan elementlarni avtomatik tiklaydi.";
  }
  if (text.includes("matemat")) {
    return "Matematika bo‘limida masala yechish, mantiq va amaliy mashqlar bor. Uy vazifani kurs detal sahifasida topshiring.";
  }
  if (text.includes("ingliz") || text.includes("english")) {
    return "Ingliz tili bo‘limida 10 jumlalik amaliy uy vazifa mavjud.";
  }
  if (text.includes("biolog")) {
    return "Biologiya bo‘limida tirik organizm haqida 150–300 so‘zli kuzatuv vazifasi bor.";
  }
  if (text.includes("rus") || text.includes("рус")) {
    return "Рус тили fanida mini-сочинение uy vazifasi mavjud.";
  }
  if (text.includes("pochemuchka") || text.includes("почемучка") || text.includes("maktab")) {
    return "Pochemuchka fani uchun ru yoki uz tilida tabiat kuzatuvi uy vazifasi berilgan.";
  }
  return "Men kurslar, uy vazifalari, coinlar, hisob va to‘lovlar bo‘yicha yordam bera olaman. Aniq savolni yozing.";
}

async function getMaxAiAnswer(question) {
  if (!window.maxEduSupabase?.functions) {
    return getLocalMaxAiAnswer(question);
  }

  try {
    const { data, error } = await window.maxEduSupabase.functions.invoke("max-ai", {
      body: { message: question }
    });
    if (!error && data?.answer) {
      return data.answer;
    }
  } catch (error) {
    console.error("MAX AI javobini olishda xato:", error);
  }

  return getLocalMaxAiAnswer(question);
}

function runMaxAiSiteMonitor() {
  document.querySelectorAll(".course-card").forEach((card) => {
    if (!card.dataset.coursePriceUzs) {
      card.dataset.coursePriceUzs = "350000";
    }
  });

  const coursePrice = document.querySelector("#course-price");
  if (coursePrice && courseDetail && !courseDetail.hidden) {
    coursePrice.textContent = "350.000";
  }
}

maxAiToggle.addEventListener("click", () => {
  setMaxAiOpen(maxAiPanel.hidden);
});

maxAiClose.addEventListener("click", () => setMaxAiOpen(false));

maxAiForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = maxAiInput.value.trim();
  if (!question) {
    return;
  }
  addMaxAiMessage(question, true);
  maxAiInput.value = "";
  addMaxAiMessage("Javob tayyorlanmoqda...");
  const answer = await getMaxAiAnswer(question);
  maxAiMessages.lastElementChild?.remove();
  addMaxAiMessage(answer);
});

document.querySelectorAll("[data-ai-prompt]").forEach((button) => {
  button.addEventListener("click", async () => {
    const question = button.dataset.aiPrompt;
    addMaxAiMessage(question, true);
    addMaxAiMessage("Javob tayyorlanmoqda...");
    const answer = await getMaxAiAnswer(question);
    maxAiMessages.lastElementChild?.remove();
    addMaxAiMessage(answer);
  });
});

runMaxAiSiteMonitor();
window.setInterval(runMaxAiSiteMonitor, 30000);
