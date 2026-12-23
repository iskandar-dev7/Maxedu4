const client = window.maxEduSupabase;
const LESSON_BUCKET = "max-edu-lessons";
const loginScreen = document.querySelector("#login-screen");
const loginForm = document.querySelector("#login-form");
const loginEmail = document.querySelector("#admin-email");
const loginPassword = document.querySelector("#admin-password");
const loginError = document.querySelector("#login-error");
const adminApp = document.querySelector("#admin-app");
const logoutButton = document.querySelector("#admin-logout");
const accountForm = document.querySelector("#account-form");
const groupForm = document.querySelector("#group-form");
const courseAdminList = document.querySelector("#course-admin-list");
const accountNameInput = document.querySelector("#account-name");
const accountEmailInput = document.querySelector("#account-email");
const accountPasswordInput = document.querySelector("#account-password");
const accountRoleInput = document.querySelector("#account-role");
const accountPhoneInput = document.querySelector("#account-phone");
const accountGroupInput = document.querySelector("#account-group");
const accountGroupField = document.querySelector("#account-group-field");
const accountFormStatus = document.querySelector("#account-form-status");
const accountFormSubmit = document.querySelector("#account-submit");
const groupNameInput = document.querySelector("#group-name");
const groupLevelInput = document.querySelector("#group-level");
const groupCourseInput = document.querySelector("#group-course");
const groupList = document.querySelector("#group-list");
const groupsEmpty = document.querySelector("#groups-empty");
const managedAccountRows = document.querySelector("#managed-account-rows");
const managedAccountsEmpty = document.querySelector("#managed-accounts-empty");
const studentCourseFilter = document.querySelector("#student-course-filter");
const attendanceDateInput = document.querySelector("#attendance-date");
const attendanceCourseFilter = document.querySelector("#attendance-course-filter");
const attendanceGroupFilter = document.querySelector("#attendance-group-filter");
const paymentMonthInput = document.querySelector("#payment-month");
const paymentCourseFilter = document.querySelector("#payment-course-filter");
const studentRows = document.querySelector("#student-rows");
const attendanceRows = document.querySelector("#attendance-rows");
const paymentRows = document.querySelector("#payment-rows");
const reviewRows = document.querySelector("#review-rows");
const studentCountLabel = document.querySelector("#student-count-label");
const studentsEmpty = document.querySelector("#students-empty");
const coursesEmpty = document.querySelector("#courses-empty");
const attendanceEmpty = document.querySelector("#attendance-empty");
const paymentsEmpty = document.querySelector("#payments-empty");
const reviewsEmpty = document.querySelector("#reviews-admin-empty");
const adminStatus = document.querySelector("#admin-status");
const pageTitle = document.querySelector("#page-title");
const siteContentForm = document.querySelector("#site-content-form");
const siteContentFields = document.querySelector("#site-content-fields");
const siteContentStatus = document.querySelector("#site-content-status");
const learningTaskForm = document.querySelector("#learning-task-form");
const learningCourseInput = document.querySelector("#learning-course");
const learningTaskModuleInput = document.querySelector("#learning-task-module");
const learningTaskGroupInput = document.querySelector("#learning-task-group");
const learningTaskTypeInput = document.querySelector("#learning-task-type");
const learningTaskTitleInput = document.querySelector("#learning-task-title");
const learningTaskDescriptionInput = document.querySelector("#learning-task-description");
const learningTaskRewardInput = document.querySelector("#learning-task-reward");
const learningHomeworkAnswerWrap = document.querySelector("#learning-homework-answer-wrap");
const learningHomeworkAnswerInput = document.querySelector("#learning-homework-answer");
const learningQuestionEditorWrap = document.querySelector("#learning-question-editor-wrap");
const learningQuestionEditorList = document.querySelector("#learning-question-editor-list");
const learningAdminFormStatus = document.querySelector("#learning-admin-form-status");
const learningAdminTaskList = document.querySelector("#learning-admin-task-list");
const learningAdminTasksEmpty = document.querySelector("#learning-admin-tasks-empty");
const courseLessonPanel = document.querySelector("#course-lesson-panel");
const courseLessonForm = document.querySelector("#course-lesson-form");
const courseLessonCourseInput = document.querySelector("#course-lesson-course");
const courseLessonFileInput = document.querySelector("#course-lesson-file");
const courseLessonStatus = document.querySelector("#course-lesson-status");
const courseLessonList = document.querySelector("#course-lesson-list");
const courseLessonEmpty = document.querySelector("#course-lesson-empty");
const homeworkReviewList = document.querySelector("#homework-review-list");
const homeworkReviewEmpty = document.querySelector("#homework-review-empty");
const teacherApprovalPanel = document.querySelector("#teacher-approval-panel");
const teacherApprovalList = document.querySelector("#teacher-approval-list");
const teacherApprovalEmpty = document.querySelector("#teacher-approval-empty");

const viewTitles = {
  groups: "Guruhlar",
  students: "O‘quvchilar",
  courses: "Fanlar",
  attendance: "Davomat",
  payments: "To‘lovlar",
  reviews: "Fikrlar",
  landing: "Bosh sahifa matni",
  learning: "Darslar va coinlar"
};
const requiredTableColumns = {
  courses: "id",
  teachers: "id",
  students: "auth_user_id, account_code, login_id",
  profiles: "login_id, auth_email, account_code, is_provisioned",
  student_groups: "id, name, level, course_id",
  student_group_memberships: "student_id, group_id",
  student_group_teachers: "group_id, teacher_user_id",
  attendance: "id",
  payments: "id",
  reviews: "id",
  site_content: "content_key",
  course_lessons: "course_id, file_name, file_path",
  learning_tasks: "id, group_id, module_name",
  learning_homework_answer_keys: "task_id",
  learning_questions: "id",
  learning_answer_keys: "question_id",
  learning_quiz_attempts: "id",
  homework_submissions: "id",
  student_coin_transactions: "id"
};
const siteContentLabels = {
  hero_badge: "Hero belgisi",
  hero_title: "Bosh sarlavha",
  hero_description: "Bosh sahifa tavsifi",
  hero_cta: "Asosiy tugma",
  benefit_one_title: "Afzallik 1 sarlavhasi",
  benefit_one_text: "Afzallik 1 matni",
  benefit_two_title: "Afzallik 2 sarlavhasi",
  benefit_two_text: "Afzallik 2 matni",
  benefit_three_title: "Afzallik 3 sarlavhasi",
  benefit_three_text: "Afzallik 3 matni",
  courses_badge: "Fanlar belgisi",
  courses_title: "Fanlar sarlavhasi",
  courses_description: "Fanlar tavsifi"
};
const attendanceStatuses = [
  { value: "present", label: "Keldi" },
  { value: "late", label: "Kechikdi" },
  { value: "absent", label: "Kelmagan" }
];
let courses = [];
let studentGroups = [];
let groupTeachers = [];
let managedAccounts = [];
let courseTeachers = [];
let students = [];
let attendanceRecords = [];
let paymentRecords = [];
let reviewRecords = [];
let courseLessons = [];
let courseHomeworkTasks = [];
let activeView = "students";
let currentUserId = "";
let isAdmin = false;
let learningTasks = [];

function showStatus(message, isError = false) {
  adminStatus.textContent = message;
  adminStatus.classList.toggle("is-error", isError);
}

function showAccountFormStatus(message, isError = false) {
  accountFormStatus.textContent = message;
  accountFormStatus.classList.toggle("is-error", isError);
}

function showSiteContentStatus(message, isError = false) {
  siteContentStatus.textContent = message;
  siteContentStatus.classList.toggle("is-error", isError);
}

function showLearningAdminFormStatus(message, isError = false) {
  learningAdminFormStatus.textContent = message;
  learningAdminFormStatus.classList.toggle("is-error", isError);
}

function showCourseLessonStatus(message, isError = false) {
  courseLessonStatus.textContent = message;
  courseLessonStatus.classList.toggle("is-error", isError);
}

async function signOut() {
  try {
    const { error } = await client.auth.signOut();
    if (error) {
      console.error("Hisobdan chiqib bo‘lmadi:", error);
      return error.message;
    }
    return "";
  } catch (error) {
    console.error("Hisobdan chiqishda tarmoq xatosi:", error);
    return "Hisobdan chiqishda tarmoq xatosi yuz berdi.";
  }
}

function showLoginError(message) {
  loginError.textContent = message;
  loginError.hidden = false;
}

async function runDatabaseRequest(request, failureMessage) {
  try {
    const result = await request;
    if (result.error) {
      console.error(`${failureMessage}:`, result.error);
      showStatus(`${failureMessage}: ${result.error.message}`, true);
      return null;
    }
    return result;
  } catch (error) {
    console.error(`${failureMessage}:`, error);
    showStatus(`${failureMessage}: tarmoq xatosi yuz berdi.`, true);
    return null;
  }
}

async function verifyRequiredTables(tableColumns = requiredTableColumns) {
  let checks;

  try {
    checks = await Promise.all(Object.entries(tableColumns).map(async ([table, column]) => {
      const { error } = await client.from(table).select(column).limit(1);
      return { table, error };
    }));
  } catch (error) {
    console.error("Admin jadvallarini tekshirib bo‘lmadi:", error);
    showLoginError("Admin jadvallarini tekshirishda tarmoq xatosi yuz berdi.");
    return false;
  }

  const missingTables = checks
    .filter(({ error }) => error && error.code === "PGRST205")
    .map(({ table }) => table);

  if (missingTables.length > 0) {
    showLoginError(
      `${missingTables.join(", ")} jadvallari Supabase’da topilmadi. Admin panel ishlashi uchun supabase-schema.sql faylini Supabase SQL Editor’da bajaring.`
    );
    return false;
  }

  const failedCheck = checks.find(({ error }) => error);
  if (failedCheck) {
    console.error(`${failedCheck.table} jadvaliga kirib bo‘lmadi:`, failedCheck.error);
    showLoginError(
      `${failedCheck.table} jadvalini tekshirib bo‘lmadi: ${failedCheck.error.message}. RLS va ruxsat sozlamalarini tekshiring.`
    );
    return false;
  }

  return true;
}

function showLogin() {
  loginScreen.hidden = false;
  adminApp.hidden = true;
  logoutButton.hidden = true;
}

function showAdminApp() {
  loginScreen.hidden = true;
  adminApp.hidden = false;
  logoutButton.hidden = false;
}

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localMonth(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthDate(month) {
  return `${month}-01`;
}

function createOption(value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  return option;
}

function fillCourseOptions(select, includeAll) {
  const firstOption = includeAll
    ? createOption("all", "Barcha fanlar")
    : createOption("", "Fanni tanlang");
  select.replaceChildren(firstOption);
  courses.forEach((course) => {
    select.append(createOption(course.id, course.title));
  });
}

function renderSiteContent(entries) {
  siteContentFields.replaceChildren();
  entries.forEach((entry) => {
    const label = document.createElement("label");
    const title = document.createElement("span");
    const help = document.createElement("small");
    const textarea = document.createElement("textarea");

    label.className = "content-editor-field";
    title.textContent = siteContentLabels[entry.content_key] || entry.label;
    help.textContent = `Supabase kaliti: ${entry.content_key}`;
    textarea.name = entry.content_key;
    textarea.value = entry.content_value;
    textarea.maxLength = 2000;
    textarea.rows = entry.content_value.length > 150 ? 4 : 2;
    textarea.required = true;
    label.append(title, textarea, help);
    siteContentFields.append(label);
  });
}

async function refreshSiteContent() {
  const result = await runDatabaseRequest(
    client.from("site_content").select("content_key, label, content_value").order("content_key"),
    "Landing matnlarini yuklab bo‘lmadi"
  );
  if (!result) {
    showSiteContentStatus(adminStatus.textContent, true);
    return false;
  }
  renderSiteContent(result.data);
  showSiteContentStatus("");
  return true;
}

function addLearningQuestionEditor() {
  const card = document.createElement("fieldset");
  const heading = document.createElement("div");
  const title = document.createElement("strong");
  const removeButton = document.createElement("button");
  const promptLabel = document.createElement("label");
  const prompt = document.createElement("textarea");
  const options = document.createElement("div");
  const correctLabel = document.createElement("label");
  const correctOption = document.createElement("select");

  card.className = "learning-question-card";
  heading.className = "learning-question-card-heading";
  title.textContent = `Savol ${learningQuestionEditorList.children.length + 1}`;
  removeButton.className = "danger-button";
  removeButton.type = "button";
  removeButton.textContent = "O‘chirish";
  removeButton.addEventListener("click", () => {
    card.remove();
    Array.from(learningQuestionEditorList.children).forEach((questionCard, index) => {
      questionCard.querySelector(".learning-question-card-heading strong").textContent = `Savol ${index + 1}`;
    });
  });
  heading.append(title, removeButton);

  promptLabel.textContent = "Savol matni";
  prompt.name = "prompt";
  prompt.maxLength = 500;
  prompt.rows = 2;
  prompt.required = true;
  prompt.placeholder = "Savolni kiriting";
  promptLabel.append(prompt);

  options.className = "learning-question-options";
  ["A", "B", "C", "D"].forEach((letter, index) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.textContent = `${letter} javob`;
    input.name = "option";
    input.type = "text";
    input.maxLength = 200;
    input.required = true;
    input.placeholder = `${letter} variant`;
    input.dataset.optionIndex = String(index);
    label.append(input);
    options.append(label);
  });

  correctLabel.textContent = "To‘g‘ri javob";
  correctOption.name = "correct_option";
  correctOption.required = true;
  [1, 2, 3, 4].forEach((option) => {
    correctOption.append(createOption(String(option), `${option} - ${String.fromCharCode(64 + option)}`));
  });
  correctLabel.append(correctOption);
  card.append(heading, promptLabel, options, correctLabel);
  learningQuestionEditorList.append(card);
}

function updateLearningTaskType() {
  const isHomework = learningTaskTypeInput.value === "homework";
  const isQuiz = learningTaskTypeInput.value === "quiz";
  learningQuestionEditorWrap.hidden = !isQuiz;
  learningHomeworkAnswerWrap.hidden = !isHomework;
  learningHomeworkAnswerInput.required = isHomework;
  learningTaskRewardInput.value = isQuiz ? "5" : "10";
  learningTaskRewardInput.max = "100";
  if (isQuiz && learningQuestionEditorList.children.length === 0) {
    addLearningQuestionEditor();
  }
}

function renderLearningAdminTasks() {
  learningAdminTaskList.replaceChildren();
  learningAdminTasksEmpty.hidden = learningTasks.length > 0;
  learningTasks.forEach((task) => {
    const row = document.createElement("article");
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    const details = document.createElement("p");
    const toggle = document.createElement("button");

    row.className = "learning-admin-task";
    title.textContent = task.title;
    details.textContent = `${getCourseName(task.course_id)} · ${task.module_name || "Umumiy"} · ${task.group_id ? getGroupName(task.group_id) : "Barcha guruhlar"} · ${task.task_type === "quiz" ? "Variantli test" : task.task_type === "text" ? "Matnli uy vazifasi" : "Uy vazifasi"} · ${task.coin_reward} coin`;
    copy.append(title, details);
    toggle.className = task.is_published ? "danger-button" : "save-row-button";
    toggle.type = "button";
    toggle.textContent = task.is_published ? "Yashirish" : "Nashr qilish";
    toggle.addEventListener("click", async () => {
      toggle.disabled = true;
      const result = await runDatabaseRequest(
        client.from("learning_tasks").update({ is_published: !task.is_published }).eq("id", task.id),
        "Vazifa holatini o‘zgartirib bo‘lmadi"
      );
      if (!result) {
        toggle.disabled = false;
        return;
      }
      await refreshLearningAdminTasks();
    });
    row.append(copy, toggle);
    learningAdminTaskList.append(row);
  });
}

async function refreshLearningAdminTasks() {
  const result = await runDatabaseRequest(
    client.from("learning_tasks")
      .select("id, course_id, group_id, module_name, task_type, title, description, coin_reward, is_published, created_at")
      .order("created_at", { ascending: false }),
    "Darslar va testlarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }
  learningTasks = result.data;
  renderLearningAdminTasks();
  return true;
}

function renderCourseLessons() {
  courseLessonList.replaceChildren();
  courseLessonEmpty.hidden = courseLessons.length > 0;
  courseLessons.forEach((lesson) => {
    const row = document.createElement("article");
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    const details = document.createElement("p");
    const link = document.createElement("a");
    const publicUrl = client.storage.from(LESSON_BUCKET).getPublicUrl(lesson.file_path).data.publicUrl;

    row.className = "learning-admin-task";
    title.textContent = getCourseName(lesson.course_id);
    details.textContent = lesson.file_name;
    link.className = "save-row-button";
    link.href = publicUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Darsni ochish";
    copy.append(title, details);
    row.append(copy, link);
    courseLessonList.append(row);
  });
}

async function refreshCourseLessons() {
  const result = await runDatabaseRequest(
    client.from("course_lessons")
      .select("course_id, file_name, file_path, updated_at")
      .order("updated_at", { ascending: false }),
    "Dars fayllarini yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }
  courseLessons = result.data;
  renderCourseLessons();
  return true;
}

async function reviewHomework(submission, approved, feedbackInput, button) {
  button.disabled = true;
  const feedback = feedbackInput.value.trim();
  const result = await runDatabaseRequest(
    client.rpc("review_homework", {
      p_submission_id: submission.id,
      p_approved: approved,
      p_feedback: feedback || null
    }),
    "Uy vazifasini tekshirib bo‘lmadi"
  );
  if (!result) {
    button.disabled = false;
    return;
  }

  showStatus(
    approved
      ? `Uy vazifasi tasdiqlandi. O‘quvchiga ${result.data?.coins_awarded || 0} coin berildi.`
      : "Uy vazifasi qayta ishlash uchun qaytarildi.",
    false
  );
  await refreshHomeworkReviews();
}

async function refreshHomeworkReviews() {
  const result = await runDatabaseRequest(
    client.from("homework_submissions")
      .select("id, task_id, user_id, answer, status, created_at")
      .eq("status", "pending")
      .order("created_at"),
    "Uy vazifalarini yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  homeworkReviewList.replaceChildren();
  homeworkReviewEmpty.hidden = result.data.length > 0;
  const taskById = new Map(learningTasks.map((task) => [task.id, task]));
  result.data.forEach((submission) => {
    const card = document.createElement("article");
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    const student = document.createElement("p");
    const answer = document.createElement("p");
    const feedback = document.createElement("textarea");
    const actions = document.createElement("div");
    const approveButton = document.createElement("button");
    const rejectButton = document.createElement("button");
    const task = taskById.get(submission.task_id);

    card.className = "homework-review-card";
    title.textContent = task?.title || "Noma’lum uy vazifasi";
    student.textContent = `O‘quvchi ID: ${submission.user_id.slice(0, 8)} · ${getCourseName(task?.course_id || "")}`;
    answer.className = "homework-review-answer";
    answer.textContent = submission.answer;
    feedback.maxLength = 1000;
    feedback.rows = 2;
    feedback.placeholder = "Rad etilsa, o‘quvchiga tavsiya yozing (ixtiyoriy)";
    actions.className = "homework-review-actions";
    approveButton.className = "save-row-button";
    approveButton.type = "button";
    approveButton.textContent = "Tasdiqlash";
    approveButton.addEventListener("click", () => reviewHomework(submission, true, feedback, approveButton));
    rejectButton.className = "danger-button";
    rejectButton.type = "button";
    rejectButton.textContent = "Qaytarish";
    rejectButton.addEventListener("click", () => reviewHomework(submission, false, feedback, rejectButton));
    actions.append(approveButton, rejectButton);
    copy.append(title, student, answer, feedback, actions);
    card.append(copy);
    homeworkReviewList.append(card);
  });
  return true;
}

async function refreshTeacherApprovals() {
  teacherApprovalPanel.hidden = !isAdmin;
  if (!isAdmin) {
    return true;
  }

  const result = await runDatabaseRequest(
    client.from("profiles")
      .select("id, full_name, is_teacher_approved")
      .eq("role", "teacher")
      .order("full_name"),
    "Ustozlarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  teacherApprovalList.replaceChildren();
  teacherApprovalEmpty.hidden = result.data.length > 0;
  result.data.forEach((profile) => {
    const row = document.createElement("div");
    const copy = document.createElement("div");
    const name = document.createElement("strong");
    const id = document.createElement("p");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    row.className = "teacher-approval-row";
    name.textContent = profile.full_name || "Ismsiz ustoz";
    id.textContent = `Hisob ID: ${profile.id.slice(0, 8)}`;
    copy.append(name, id);
    label.className = "teacher-approval-status";
    checkbox.type = "checkbox";
    checkbox.checked = profile.is_teacher_approved;
    checkbox.setAttribute("aria-label", `${name.textContent} uy vazifalarini tekshirish huquqi`);
    label.append(checkbox, document.createTextNode(
      profile.is_teacher_approved ? "Tekshiruvchi sifatida tasdiqlangan" : "Tekshiruvchi sifatida tasdiqlash"
    ));
    checkbox.addEventListener("change", async () => {
      checkbox.disabled = true;
      const updateResult = await runDatabaseRequest(
        client.from("profiles").update({ is_teacher_approved: checkbox.checked }).eq("id", profile.id),
        "Ustoz ruxsatini o‘zgartirib bo‘lmadi"
      );
      if (!updateResult) {
        checkbox.checked = !checkbox.checked;
      } else {
        showStatus(
          checkbox.checked ? "Ustoz uy vazifalarini tekshirish huquqiga ega bo‘ldi." : "Ustozning tekshirish huquqi olib tashlandi.",
          false
        );
      }
      checkbox.disabled = false;
    });
    row.append(copy, label);
    teacherApprovalList.append(row);
  });
  return true;
}

async function loadLearningAdminView() {
  learningTaskForm.hidden = !isAdmin;
  courseLessonPanel.hidden = !isAdmin;
  document.querySelector(".learning-admin-tasks").hidden = !isAdmin;
  teacherApprovalPanel.hidden = !isAdmin;

  if (isAdmin) {
    if (!(await refreshLearningAdminTasks())) {
      return false;
    }
    const results = await Promise.all([
      refreshCourseLessons(),
      refreshHomeworkReviews(),
      refreshTeacherApprovals()
    ]);
    return results.every(Boolean);
  }

  if (!(await refreshLearningAdminTasks())) {
    return false;
  }
  return refreshHomeworkReviews();
}

function collectLearningQuestions() {
  return Array.from(learningQuestionEditorList.querySelectorAll(".learning-question-card")).map((card) => ({
    prompt: card.querySelector('[name="prompt"]').value.trim(),
    options: Array.from(card.querySelectorAll('[name="option"]')).map((input) => input.value.trim()),
    correct_option: Number(card.querySelector('[name="correct_option"]').value)
  }));
}

function getCourseName(courseId) {
  return courses.find((course) => course.id === courseId)?.title || "Noma’lum fan";
}

function renderCourseHomeworkSection(course, section) {
  section.replaceChildren();
  section.className = "course-admin-homework";

  const headingRow = document.createElement("div");
  const heading = document.createElement("h4");
  const addButton = document.createElement("button");
  const taskList = document.createElement("div");
  const chooser = document.createElement("div");
  const textChoice = document.createElement("button");
  const quizChoice = document.createElement("button");
  const formWrap = document.createElement("div");

  headingRow.className = "course-homework-heading";
  heading.textContent = "Uyga vazifa";
  addButton.type = "button";
  addButton.className = "secondary-button course-add-task-button";
  addButton.textContent = "+ Uyga vazifa qo‘shish";
  headingRow.append(heading, addButton);

  taskList.className = "course-homework-list";

  const tasks = courseHomeworkTasks.filter((task) =>
    task.course_id === course.id
    && ["homework", "text", "quiz"].includes(task.task_type)
  );
  if (tasks.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "Bu fanga hali uy vazifasi qo‘shilmagan.";
    taskList.append(emptyState);
  }

  tasks.forEach((task) => {
    const row = document.createElement("article");
    const copy = document.createElement("div");
    const name = document.createElement("strong");
    const details = document.createElement("p");
    const toggleButton = document.createElement("button");

    row.className = "course-homework-row";
    name.textContent = task.title;
    details.textContent = `${task.is_published ? "Saytda nashr qilingan" : "Yashirilgan"} · ${task.module_name || "Umumiy"} · ${task.group_id ? getGroupName(task.group_id) : "Barcha guruhlar"} · ${task.task_type === "quiz" ? "Variantli test" : task.task_type === "text" ? "Matnli uy vazifasi" : "Uy vazifasi"} · ${task.coin_reward} coin`;
    copy.append(name, details);
    toggleButton.className = task.is_published ? "danger-button" : "save-row-button";
    toggleButton.type = "button";
    toggleButton.textContent = task.is_published ? "Yashirish" : "Nashr qilish";
    toggleButton.addEventListener("click", async () => {
      toggleButton.disabled = true;
      const result = await runDatabaseRequest(
        client.from("learning_tasks")
          .update({ is_published: !task.is_published })
          .eq("id", task.id),
        "Uy vazifasi holatini o‘zgartirib bo‘lmadi"
      );
      if (!result) {
        toggleButton.disabled = false;
        return;
      }
      await refreshCourseHomework();
    });
    row.append(copy, toggleButton);
    taskList.append(row);
  });

  chooser.className = "course-task-chooser";
  chooser.hidden = true;
  textChoice.type = "button";
  textChoice.className = "course-task-choice";
  textChoice.innerHTML = "<strong>Matnli uy vazifa</strong><span>O‘quvchi javobini matn ko‘rinishida topshiradi</span>";
  quizChoice.type = "button";
  quizChoice.className = "course-task-choice";
  quizChoice.innerHTML = "<strong>Variantli test</strong><span>Har savolga 4 ta javob va to‘g‘ri variant belgilanadi</span>";
  chooser.append(textChoice, quizChoice);
  formWrap.className = "course-task-form-wrap";
  formWrap.hidden = true;

  addButton.addEventListener("click", () => {
    chooser.hidden = !chooser.hidden;
    formWrap.hidden = true;
  });

  function createTaskFields(taskType) {
    const form = document.createElement("form");
    const fields = document.createElement("div");
    const titleLabel = document.createElement("label");
    const titleInput = document.createElement("input");
    const moduleLabel = document.createElement("label");
    const moduleInput = document.createElement("input");
    const groupLabel = document.createElement("label");
    const groupSelect = document.createElement("select");
    const rewardLabel = document.createElement("label");
    const rewardInput = document.createElement("input");
    const descriptionLabel = document.createElement("label");
    const descriptionInput = document.createElement("textarea");
    const status = document.createElement("p");
    const submitButton = document.createElement("button");

    form.className = "course-homework-form";
    fields.className = "course-homework-form-grid";
    titleLabel.textContent = taskType === "quiz" ? "Test nomi" : "Uy vazifa nomi";
    titleInput.type = "text";
    titleInput.maxLength = 120;
    titleInput.required = true;
    titleInput.placeholder = taskType === "quiz" ? "Masalan, 5-mavzu testi" : "Masalan, 5-mavzu mashqlari";
    titleLabel.append(titleInput);

    moduleLabel.textContent = "Modul";
    moduleInput.type = "text";
    moduleInput.maxLength = 80;
    moduleInput.value = "Umumiy";
    moduleInput.placeholder = "Masalan, 1-modul";
    moduleInput.required = true;
    moduleLabel.append(moduleInput);

    groupLabel.textContent = "Guruhga biriktirish";
    fillTaskGroupOptions(groupSelect, course.id);
    groupLabel.append(groupSelect);

    rewardLabel.textContent = "Mukofot (coin)";
    rewardInput.type = "number";
    rewardInput.min = "1";
    rewardInput.max = "100";
    rewardInput.step = "1";
    rewardInput.value = "10";
    rewardInput.required = true;
    rewardLabel.append(rewardInput);

    descriptionLabel.textContent = "Ko‘rsatma";
    descriptionInput.rows = 3;
    descriptionInput.maxLength = 1200;
    descriptionInput.required = true;
    descriptionInput.placeholder = taskType === "quiz"
      ? "O‘quvchiga test bo‘yicha ko‘rsatma bering"
      : "Uy vazifasini qanday bajarishni yozing";
    descriptionLabel.className = "course-homework-description";
    descriptionLabel.append(descriptionInput);

    fields.append(titleLabel, moduleLabel, groupLabel, rewardLabel, descriptionLabel);
    status.className = "course-homework-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    submitButton.className = "primary-button";
    submitButton.type = "submit";
    submitButton.textContent = taskType === "quiz" ? "Testni qo‘shish" : "Uy vazifasini qo‘shish";
    form.append(fields, status);

    return {
      form,
      titleInput,
      moduleInput,
      groupSelect,
      rewardInput,
      descriptionInput,
      status,
      submitButton
    };
  }

  function openTextForm() {
    chooser.hidden = true;
    formWrap.hidden = false;
    formWrap.replaceChildren();
    const parts = createTaskFields("text");
    parts.form.append(parts.submitButton);

    parts.form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!isAdmin) return;
      const title = parts.titleInput.value.trim();
      const moduleName = parts.moduleInput.value.trim();
      const description = parts.descriptionInput.value.trim();
      const reward = Number(parts.rewardInput.value);
      if (!title || !moduleName || !description || !Number.isInteger(reward) || reward < 1 || reward > 100) {
        parts.status.textContent = "Nom, modul, ko‘rsatma va coin miqdorini tekshiring.";
        parts.status.classList.add("is-error");
        return;
      }
      parts.submitButton.disabled = true;
      parts.status.textContent = "Matnli uy vazifa saqlanmoqda...";
      const result = await runDatabaseRequest(
        client.rpc("create_learning_task", {
          p_course_id: course.id,
          p_task_type: "text",
          p_title: title,
          p_description: description,
          p_coin_reward: reward,
          p_questions: [],
          p_correct_answer: null,
          p_group_id: parts.groupSelect.value || null,
          p_module_name: moduleName
        }),
        "Matnli uy vazifani yaratib bo‘lmadi"
      );
      parts.submitButton.disabled = false;
      if (!result) {
        parts.status.textContent = adminStatus.textContent;
        parts.status.classList.add("is-error");
        return;
      }
      await refreshCourseHomework();
    });
    formWrap.append(parts.form);
  }

  function openQuizForm() {
    chooser.hidden = true;
    formWrap.hidden = false;
    formWrap.replaceChildren();
    const parts = createTaskFields("quiz");
    const questionsWrap = document.createElement("div");
    const questionsHeading = document.createElement("div");
    const addQuestion = document.createElement("button");
    const questionsList = document.createElement("div");

    questionsWrap.className = "course-quiz-questions";
    questionsHeading.className = "course-quiz-heading";
    questionsHeading.innerHTML = "<strong>Test savollari</strong>";
    addQuestion.type = "button";
    addQuestion.className = "secondary-button";
    addQuestion.textContent = "+ Savol qo‘shish";
    questionsHeading.append(addQuestion);
    questionsList.className = "course-quiz-question-list";
    questionsWrap.append(questionsHeading, questionsList);
    parts.form.append(questionsWrap, parts.submitButton);

    function addQuestionCard() {
      const card = document.createElement("div");
      const promptLabel = document.createElement("label");
      const promptInput = document.createElement("input");
      const options = document.createElement("div");
      const correctLabel = document.createElement("label");
      const correctSelect = document.createElement("select");
      card.className = "course-quiz-question";
      promptLabel.textContent = "Savol";
      promptInput.type = "text";
      promptInput.maxLength = 500;
      promptInput.required = true;
      promptLabel.append(promptInput);
      options.className = "course-quiz-options";
      ["A", "B", "C", "D"].forEach((letter, index) => {
        const optionLabel = document.createElement("label");
        const optionInput = document.createElement("input");
        optionLabel.textContent = `${letter} javob`;
        optionInput.type = "text";
        optionInput.maxLength = 200;
        optionInput.required = true;
        optionLabel.append(optionInput);
        options.append(optionLabel);
        optionInput.dataset.optionIndex = String(index);
      });
      correctLabel.textContent = "To‘g‘ri javob";
      ["A", "B", "C", "D"].forEach((letter, index) => {
        const option = document.createElement("option");
        option.value = String(index + 1);
        option.textContent = `${letter} variant`;
        correctSelect.append(option);
      });
      correctLabel.append(correctSelect);
      card.append(promptLabel, options, correctLabel);
      questionsList.append(card);
    }

    addQuestion.addEventListener("click", addQuestionCard);
    addQuestionCard();

    parts.form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const title = parts.titleInput.value.trim();
      const moduleName = parts.moduleInput.value.trim();
      const description = parts.descriptionInput.value.trim();
      const reward = Number(parts.rewardInput.value);
      const questions = Array.from(questionsList.querySelectorAll(".course-quiz-question")).map((card) => ({
        prompt: card.querySelector("input[type='text']").value.trim(),
        options: Array.from(card.querySelectorAll(".course-quiz-options input")).map((input) => input.value.trim()),
        correct_option: Number(card.querySelector("select").value)
      }));
      if (!title || !moduleName || !description || questions.length === 0
        || questions.some((question) => !question.prompt || question.options.some((option) => !option))
        || !Number.isInteger(reward) || reward < 1 || reward > 100) {
        parts.status.textContent = "Test nomi, modul, barcha savollar va coin miqdorini tekshiring.";
        parts.status.classList.add("is-error");
        return;
      }
      parts.submitButton.disabled = true;
      const result = await runDatabaseRequest(
        client.rpc("create_learning_task", {
          p_course_id: course.id,
          p_task_type: "quiz",
          p_title: title,
          p_description: description,
          p_coin_reward: reward,
          p_questions: questions,
          p_correct_answer: null,
          p_group_id: parts.groupSelect.value || null,
          p_module_name: moduleName
        }),
        "Testni yaratib bo‘lmadi"
      );
      parts.submitButton.disabled = false;
      if (!result) {
        parts.status.textContent = adminStatus.textContent;
        parts.status.classList.add("is-error");
        return;
      }
      await refreshCourseHomework();
    });
    formWrap.append(parts.form);
  }

  textChoice.addEventListener("click", openTextForm);
  quizChoice.addEventListener("click", openQuizForm);
  section.append(headingRow, taskList, chooser, formWrap);
}

function renderCourseAdmin() {
  courseAdminList.replaceChildren();
  coursesEmpty.hidden = courses.length > 0;

  courses.forEach((course) => {
    const card = document.createElement("article");
    const heading = document.createElement("div");
    const headingCopy = document.createElement("div");
    const title = document.createElement("h3");
    const category = document.createElement("p");
    const homeworkSection = document.createElement("section");
    const teacherList = document.createElement("div");
    const teachers = courseTeachers.filter((teacher) => teacher.course_id === course.id);
    const form = document.createElement("form");
    const fields = document.createElement("div");
    const nameLabel = document.createElement("label");
    const nameInput = document.createElement("input");
    const descriptionLabel = document.createElement("label");
    const descriptionInput = document.createElement("input");
    const photoLabel = document.createElement("label");
    const photoInput = document.createElement("input");
    const submitButton = document.createElement("button");

    card.className = "course-admin-card";
    card.dataset.courseId = course.id;
    heading.className = "course-admin-card-heading";
    title.textContent = course.title;
    category.textContent = course.category_label || "Fan";
    headingCopy.append(title, category);
    heading.append(headingCopy);

    if (isAdmin) {
      renderCourseHomeworkSection(course, homeworkSection);
    }

    teacherList.className = "course-admin-teachers";
    if (teachers.length === 0) {
      const emptyTeachers = document.createElement("p");
      emptyTeachers.className = "empty-state";
      emptyTeachers.textContent = "Bu fanga hali ustoz qo‘shilmagan.";
      teacherList.append(emptyTeachers);
    }

    teachers.forEach((teacher) => {
      const teacherRow = document.createElement("div");
      const teacherCopy = document.createElement("div");
      const teacherName = document.createElement("strong");
      const teacherDescription = document.createElement("p");

      teacherRow.className = "course-admin-teacher";
      teacherName.textContent = teacher.full_name;
      teacherDescription.textContent = teacher.description || "Qo‘shimcha ma’lumot berilmagan.";
      teacherCopy.append(teacherName, teacherDescription);
      teacherRow.append(teacherCopy);

      if (!teacher.is_active) {
        const inactiveStatus = document.createElement("span");
        inactiveStatus.className = "course-admin-teacher-status";
        inactiveStatus.textContent = "Faol emas";
        teacherRow.append(inactiveStatus);
      }

      teacherList.append(teacherRow);
    });

    form.className = "course-admin-teacher-form";
    fields.className = "form-grid";
    nameLabel.textContent = "Ustoz ismi";
    nameInput.name = "full_name";
    nameInput.type = "text";
    nameInput.maxLength = 80;
    nameInput.placeholder = "Ism va familiya";
    nameInput.required = true;
    nameLabel.append(nameInput);
    descriptionLabel.textContent = "Qisqacha ma’lumot";
    descriptionInput.name = "description";
    descriptionInput.type = "text";
    descriptionInput.maxLength = 140;
    descriptionInput.placeholder = "Tajriba yoki yo‘nalishi";
    descriptionLabel.append(descriptionInput);
    photoLabel.textContent = "Rasm havolasi (ixtiyoriy)";
    photoInput.name = "photo_url";
    photoInput.type = "url";
    photoInput.placeholder = "https://...";
    photoLabel.append(photoInput);
    submitButton.className = "primary-button";
    submitButton.type = "submit";
    submitButton.textContent = "Ustoz qo‘shish";
    fields.append(nameLabel, descriptionLabel, photoLabel, submitButton);
    form.append(fields);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const fullName = nameInput.value.trim();
      const description = descriptionInput.value.trim();
      const rawPhotoUrl = photoInput.value.trim();
      let photoUrl = null;

      if (!fullName) {
        showStatus("Ustozning ismini kiriting.", true);
        nameInput.focus();
        return;
      }

      if (rawPhotoUrl) {
        let parsedPhotoUrl;
        try {
          parsedPhotoUrl = new URL(rawPhotoUrl);
        } catch (error) {
          if (error instanceof TypeError) {
            showStatus("Rasm havolasini tekshiring.", true);
            photoInput.focus();
            return;
          }
          throw error;
        }

        if (parsedPhotoUrl.protocol !== "http:" && parsedPhotoUrl.protocol !== "https:") {
          showStatus("Rasm havolasi http:// yoki https:// bilan boshlanishi kerak.", true);
          photoInput.focus();
          return;
        }

        photoUrl = parsedPhotoUrl.href;
      }

      submitButton.disabled = true;
      const insertResult = await runDatabaseRequest(
        client.from("teachers").insert({
          course_id: course.id,
          full_name: fullName,
          description,
          photo_url: photoUrl,
          sort_order: Math.max(0, ...teachers.map((teacher) => teacher.sort_order || 0)) + 1,
          is_active: true
        }),
        "Ustozni qo‘shib bo‘lmadi"
      );
      submitButton.disabled = false;
      if (!insertResult) {
        return;
      }

      form.reset();
      if (await refreshCourseTeachers()) {
        showStatus(`${fullName} ${course.title} faniga qo‘shildi.`, false);
      }
    });

    card.append(heading);
    if (isAdmin) {
      card.append(homeworkSection);
    }
    card.append(teacherList, form);
    courseAdminList.append(card);
  });
}

function makeCourseChip(courseId) {
  const chip = document.createElement("span");
  chip.className = "course-chip";
  chip.textContent = getCourseName(courseId);
  return chip;
}

function makeCell(content) {
  const cell = document.createElement("td");
  if (content instanceof Node) {
    cell.append(content);
  } else {
    cell.textContent = content;
  }
  return cell;
}

function studentsForFilter(filter) {
  return students.filter((student) => filter === "all" || student.course_id === filter);
}

function getGroupName(groupId) {
  const group = studentGroups.find((item) => item.id === groupId);
  return group ? `${group.name} · ${group.level}` : "Guruhsiz";
}

function fillTaskGroupOptions(select, courseId) {
  const options = [createOption("", "Barcha guruhlar")];
  studentGroups
    .filter((group) => group.course_id === courseId)
    .forEach((group) => {
      options.push(createOption(group.id, `${group.name} · ${group.level}`));
    });
  select.replaceChildren(...options);
}

function refreshLearningTaskGroupOptions() {
  fillTaskGroupOptions(learningTaskGroupInput, learningCourseInput.value);
}

function renderGroups() {
  groupList.replaceChildren();
  groupsEmpty.hidden = studentGroups.length > 0;
  accountGroupInput.replaceChildren(
    createOption("", studentGroups.length ? "Guruhni tanlang" : "Avval guruh yarating")
  );
  studentGroups.forEach((group) => {
    accountGroupInput.append(
      createOption(group.id, `${group.name} · ${group.level} (${getCourseName(group.course_id)})`)
    );

    const card = document.createElement("article");
    const title = document.createElement("strong");
    const details = document.createElement("p");
    const assignedStudents = students.filter((student) => student.group_id === group.id);
    const assignedTeachers = groupTeachers.filter((assignment) => assignment.group_id === group.id);
    const studentAssignment = createGroupAssignment(group, "student");
    const teacherAssignment = createGroupAssignment(group, "teacher");
    const attendanceButton = document.createElement("button");
    const studentList = document.createElement("ul");
    const teacherList = document.createElement("ul");
    card.className = "student-group-card group-admin-card";
    title.textContent = group.name;
    details.textContent = `${group.level} · ${getCourseName(group.course_id)} · ${assignedStudents.length} o‘quvchi · ${assignedTeachers.length} ustoz`;
    attendanceButton.className = "save-row-button group-attendance-button";
    attendanceButton.type = "button";
    attendanceButton.textContent = "Davomat olish";
    attendanceButton.setAttribute("aria-label", `${group.name} guruhi davomatini olish`);
    attendanceButton.addEventListener("click", () => {
      attendanceCourseFilter.value = group.course_id;
      attendanceGroupFilter.value = group.id;
      document.querySelector('.admin-tab[data-view="attendance"]').click();
    });
    studentList.className = "group-members-list";
    teacherList.className = "group-members-list";
    studentList.setAttribute("aria-label", `${group.name} guruhidagi o‘quvchilar`);
    teacherList.setAttribute("aria-label", `${group.name} guruhidagi ustozlar`);
    assignedStudents.forEach((student) => {
      const member = document.createElement("li");
      member.textContent = student.full_name;
      studentList.append(member);
    });
    if (assignedStudents.length === 0) {
      const empty = document.createElement("li");
      empty.textContent = "O‘quvchi biriktirilmagan";
      studentList.append(empty);
    }
    assignedTeachers.forEach((assignment) => {
      const teacher = managedAccounts.find((account) => account.id === assignment.teacher_user_id);
      if (!teacher) {
        return;
      }
      const member = document.createElement("li");
      const name = document.createElement("span");
      const removeButton = document.createElement("button");
      name.textContent = teacher.full_name || teacher.login_id || "Ustoz";
      removeButton.className = "danger-button";
      removeButton.type = "button";
      removeButton.textContent = "Olib tashlash";
      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        const result = await runDatabaseRequest(
          client.from("student_group_teachers")
            .delete()
            .eq("group_id", group.id)
            .eq("teacher_user_id", teacher.id),
          "Ustozni guruhdan olib tashlab bo‘lmadi"
        );
        if (!result) {
          removeButton.disabled = false;
          return;
        }
        if (await refreshGroups()) {
          showStatus(`${teacher.full_name || teacher.login_id} ustoz guruhdan olib tashlandi.`, false);
        }
      });
      member.append(name, removeButton);
      teacherList.append(member);
    });
    if (assignedTeachers.length === 0) {
      const empty = document.createElement("li");
      empty.textContent = "Ustoz biriktirilmagan";
      teacherList.append(empty);
    }
    card.append(title, details, attendanceButton, studentAssignment, studentList, teacherAssignment, teacherList);
    groupList.append(card);
  });
  updateAccountRoleFields();
}

function refreshAttendanceGroupOptions() {
  const selectedGroupId = attendanceGroupFilter.value;
  attendanceGroupFilter.replaceChildren(
    createOption("all", "Barcha guruhlar"),
    ...studentGroups.map((group) => createOption(
      group.id,
      `${group.name} · ${group.level} (${getCourseName(group.course_id)})`
    ))
  );
  attendanceGroupFilter.value = studentGroups.some((group) => group.id === selectedGroupId)
    ? selectedGroupId
    : "all";
}

function createGroupAssignment(group, role) {
  const wrapper = document.createElement("div");
  const label = document.createElement("label");
  const select = document.createElement("select");
  const addButton = document.createElement("button");
  const isStudent = role === "student";
  const options = isStudent
    ? students.filter((student) => student.course_id === group.course_id)
      .map((student) => ({ value: student.id, label: student.full_name }))
    : managedAccounts.filter((account) => account.role === "teacher")
      .map((account) => ({ value: account.id, label: account.full_name || account.login_id }));

  wrapper.className = "group-assignment";
  label.textContent = isStudent ? "O‘quvchi qo‘shish" : "Ustoz qo‘shish";
  select.append(createOption("", isStudent ? "O‘quvchini tanlang" : "Ustozni tanlang"));
  options.forEach((option) => select.append(createOption(option.value, option.label)));
  label.append(select);
  addButton.className = "save-row-button";
  addButton.type = "button";
  addButton.textContent = "Guruhga qo‘shish";
  addButton.disabled = options.length === 0;
  addButton.addEventListener("click", async () => {
    if (!select.value) {
      select.focus();
      return;
    }
    addButton.disabled = true;
    const request = isStudent
      ? client.from("student_group_memberships").upsert(
        { student_id: select.value, group_id: group.id },
        { onConflict: "student_id" }
      )
      : client.from("student_group_teachers").upsert(
        { group_id: group.id, teacher_user_id: select.value },
        { onConflict: "group_id,teacher_user_id" }
      );
    const result = await runDatabaseRequest(
      request,
      isStudent ? "O‘quvchini guruhga qo‘shib bo‘lmadi" : "Ustozni guruhga qo‘shib bo‘lmadi"
    );
    if (!result) {
      addButton.disabled = false;
      return;
    }
    const person = options.find((option) => option.value === select.value);
    const refreshed = isStudent
      ? await refreshStudents()
      : await refreshGroups();
    addButton.disabled = false;
    if (refreshed) {
      showStatus(
        `${person.label} ${group.name} guruhiga ${isStudent ? "biriktirildi" : "ustoz sifatida biriktirildi"}.`,
        false
      );
    }
  });
  wrapper.append(label, addButton);
  return wrapper;
}

function renderManagedAccounts() {
  managedAccountRows.replaceChildren();
  managedAccountsEmpty.hidden = managedAccounts.length > 0;

  managedAccounts.forEach((account) => {
    const row = document.createElement("tr");
    const removeButton = document.createElement("button");
    removeButton.className = "danger-button";
    removeButton.type = "button";
    removeButton.textContent = "O‘chirish";
    removeButton.setAttribute("aria-label", `${account.full_name || account.login_id} hisobini o‘chirish`);
    removeButton.addEventListener("click", async () => {
      const accountName = account.full_name || account.login_id;
      if (!window.confirm(`${accountName} hisobini butunlay o‘chirasizmi?`)) {
        return;
      }

      removeButton.disabled = true;
      const result = await runDatabaseRequest(
        client.functions.invoke("delete-managed-account", {
          body: { userId: account.id }
        }),
        "Foydalanuvchi hisobini o‘chirib bo‘lmadi"
      );
      if (!result) {
        removeButton.disabled = false;
        return;
      }

      if (await refreshAll()) {
        showStatus(`${accountName} hisobi o‘chirildi.`, false);
      }
    });
    row.append(
      makeCell(account.account_code),
      makeCell(account.full_name || "Ism ko‘rsatilmagan"),
      makeCell(account.role === "teacher" ? "Ustoz" : "O‘quvchi"),
      makeCell(account.auth_email || "—"),
      makeCell(account.login_id || "—"),
      makeCell(removeButton)
    );
    managedAccountRows.append(row);
  });
}

function updateAccountRoleFields() {
  const isStudent = accountRoleInput.value === "student";
  accountGroupField.hidden = !isStudent;
  accountGroupInput.required = isStudent;
  accountGroupInput.disabled = !isStudent || studentGroups.length === 0;
}

accountRoleInput.addEventListener("change", updateAccountRoleFields);
updateAccountRoleFields();

function renderStudents() {
  const filteredStudents = studentsForFilter(studentCourseFilter.value);
  studentRows.replaceChildren();
  studentCountLabel.textContent = `${filteredStudents.length} nafar o‘quvchi`;
  studentsEmpty.hidden = filteredStudents.length > 0;

  filteredStudents.forEach((student) => {
    const row = document.createElement("tr");
    const identity = document.createElement("div");
    const accountCode = document.createElement("strong");
    const loginId = document.createElement("small");
    const name = document.createElement("span");
    const removeButton = document.createElement("button");
    const groupCell = document.createElement("div");
    const groupSelect = makeTableSelect(
      [
        { value: "", label: "Guruhni tanlang" },
        ...studentGroups
          .filter((group) => group.course_id === student.course_id)
          .map((group) => ({
            value: group.id,
            label: `${group.name} · ${group.level}`
          }))
      ],
      student.group_id || "",
      "table-select"
    );
    const saveGroupButton = document.createElement("button");

    identity.className = "student-identity";
    accountCode.textContent = student.account_code || "ID yo‘q";
    loginId.textContent = student.login_id || (student.auth_user_id ? "Email bilan kiradi" : "Hisob yaratilmagan");
    identity.append(accountCode, loginId);

    name.className = "student-name";
    name.textContent = student.full_name;
    groupCell.className = "student-group-assignment";
    saveGroupButton.className = "save-row-button";
    saveGroupButton.type = "button";
    saveGroupButton.textContent = "Guruhni saqlash";
    saveGroupButton.disabled = groupSelect.options.length < 2;
    saveGroupButton.addEventListener("click", async () => {
      saveGroupButton.disabled = true;
      const request = groupSelect.value
        ? client.from("student_group_memberships").upsert(
          { student_id: student.id, group_id: groupSelect.value },
          { onConflict: "student_id" }
        )
        : client.from("student_group_memberships").delete().eq("student_id", student.id);
      const result = await runDatabaseRequest(request, "O‘quvchini guruhga biriktirib bo‘lmadi");
      saveGroupButton.disabled = false;
      if (!result) {
        return;
      }

      student.group_id = groupSelect.value || null;
      renderGroups();
      renderStudents();
      showStatus(
        student.group_id
          ? `${student.full_name} ${getGroupName(student.group_id)} guruhiga biriktirildi.`
          : `${student.full_name} guruhdan chiqarildi.`,
        false
      );
    });
    groupCell.append(groupSelect, saveGroupButton);

    removeButton.className = "danger-button";
    removeButton.type = "button";
    removeButton.textContent = "O‘chirish";
    removeButton.setAttribute("aria-label", `${student.full_name} o‘quvchini o‘chirish`);
    removeButton.addEventListener("click", async () => {
      if (!window.confirm(`${student.full_name} o‘quvchini ro‘yxatdan o‘chirasizmi?`)) {
        return;
      }

      removeButton.disabled = true;
      let deleteResult;
      if (student.auth_user_id) {
        deleteResult = await runDatabaseRequest(
          client.functions.invoke("delete-managed-account", {
            body: { userId: student.auth_user_id }
          }),
          "O‘quvchi hisobini o‘chirib bo‘lmadi"
        );
      } else {
        deleteResult = await runDatabaseRequest(
          client.from("students").delete().eq("id", student.id),
          "O‘quvchini o‘chirib bo‘lmadi"
        );
      }
      if (!deleteResult) {
        removeButton.disabled = false;
        return;
      }

      if (await refreshAll()) {
        showStatus("O‘quvchi hisobi va unga tegishli yozuvlar o‘chirildi.", false);
      }
    });

    row.append(
      makeCell(identity),
      makeCell(name),
      makeCell(student.phone || "—"),
      makeCell(makeCourseChip(student.course_id)),
      makeCell(groupCell),
      makeCell(removeButton)
    );
    studentRows.append(row);
  });
}

function makeTableSelect(options, selectedValue, className) {
  const select = document.createElement("select");
  select.className = className;
  options.forEach((optionData) => {
    select.append(createOption(optionData.value, optionData.label));
  });
  select.value = selectedValue;
  return select;
}

function renderAttendance() {
  const date = attendanceDateInput.value;
  const studentsForDate = studentsForFilter(attendanceCourseFilter.value)
    .filter((student) => attendanceGroupFilter.value === "all" || student.group_id === attendanceGroupFilter.value);
  const records = new Map(attendanceRecords.map((record) => [record.student_id, record.status]));
  attendanceRows.replaceChildren();
  attendanceEmpty.hidden = studentsForDate.length > 0;

  studentsForDate.forEach((student) => {
    const row = document.createElement("tr");
    const name = document.createElement("span");
    const statusSelect = makeTableSelect(
      [{ value: "", label: "Belgilanmagan" }, ...attendanceStatuses],
      records.get(student.id) || "",
      "table-select"
    );
    const saveButton = document.createElement("button");

    name.className = "student-name";
    name.textContent = student.full_name;
    saveButton.className = "save-row-button";
    saveButton.type = "button";
    saveButton.textContent = "Saqlash";
    saveButton.addEventListener("click", async () => {
      if (!statusSelect.value) {
        showStatus("Davomat holatini tanlang.", true);
        statusSelect.focus();
        return;
      }

      saveButton.disabled = true;
      const saveResult = await runDatabaseRequest(
        client.from("attendance").upsert({
          student_id: student.id,
          attendance_date: date,
          status: statusSelect.value
        }, { onConflict: "student_id,attendance_date" }),
        "Davomatni saqlab bo‘lmadi"
      );

      if (!saveResult) {
        saveButton.disabled = false;
        return;
      }

      const attendanceRefreshed = await refreshAttendance();
      const statsRefreshed = await refreshStats();
      if (attendanceRefreshed && statsRefreshed) {
        showStatus("Davomat saqlandi.", false);
      }
    });

    row.append(
      makeCell(name),
      makeCell(makeCourseChip(student.course_id)),
      makeCell(statusSelect),
      makeCell(saveButton)
    );
    attendanceRows.append(row);
  });
}

function renderPayments() {
  const monthRecords = new Map(paymentRecords.map((record) => [record.student_id, record]));
  const studentsForMonth = studentsForFilter(paymentCourseFilter.value);
  paymentRows.replaceChildren();
  paymentsEmpty.hidden = studentsForMonth.length > 0;

  studentsForMonth.forEach((student) => {
    const row = document.createElement("tr");
    const name = document.createElement("span");
    const payment = monthRecords.get(student.id) || { amount: "", status: "unpaid" };
    const amountInput = document.createElement("input");
    const statusSelect = makeTableSelect(
      [
        { value: "unpaid", label: "To‘lanmagan" },
        { value: "paid", label: "To‘langan" }
      ],
      payment.status,
      "table-select"
    );
    const saveButton = document.createElement("button");

    name.className = "student-name";
    name.textContent = student.full_name;
    amountInput.className = "amount-input";
    amountInput.type = "number";
    amountInput.min = "0";
    amountInput.step = "1000";
    amountInput.placeholder = "Masalan, 500000";
    amountInput.value = payment.amount;
    amountInput.setAttribute("aria-label", `${student.full_name} uchun oylik to‘lov summasi`);
    saveButton.className = "save-row-button";
    saveButton.type = "button";
    saveButton.textContent = "Saqlash";
    saveButton.addEventListener("click", async () => {
      const amountValue = amountInput.value.trim();
      const amount = Number(amountValue);
      if (!amountValue || !Number.isFinite(amount) || amount < 0) {
        showStatus("To‘lov summasini 0 yoki undan katta qilib kiriting.", true);
        amountInput.focus();
        return;
      }

      saveButton.disabled = true;
      const saveResult = await runDatabaseRequest(
        client.from("payments").upsert({
          student_id: student.id,
          payment_month: monthDate(paymentMonthInput.value),
          amount,
          status: statusSelect.value,
          paid_at: statusSelect.value === "paid" ? new Date().toISOString() : null
        }, { onConflict: "student_id,payment_month" }),
        "To‘lovni saqlab bo‘lmadi"
      );

      if (!saveResult) {
        saveButton.disabled = false;
        return;
      }

      const paymentsRefreshed = await refreshPayments();
      const statsRefreshed = await refreshStats();
      if (paymentsRefreshed && statsRefreshed) {
        showStatus("To‘lov ma’lumoti saqlandi.", false);
      }
    });

    row.append(
      makeCell(name),
      makeCell(makeCourseChip(student.course_id)),
      makeCell(amountInput),
      makeCell(statusSelect),
      makeCell(saveButton)
    );
    paymentRows.append(row);
  });
}

function renderReviews() {
  reviewRows.replaceChildren();
  reviewsEmpty.hidden = reviewRecords.length > 0;

  reviewRecords.forEach((review) => {
    const row = document.createElement("tr");
    const author = document.createElement("span");
    const date = document.createElement("small");
    const rating = document.createElement("span");
    const message = document.createElement("p");
    const state = document.createElement("span");
    const actions = document.createElement("div");
    const approvalButton = document.createElement("button");
    const deleteButton = document.createElement("button");
    const createdAt = new Date(review.created_at);

    author.className = "student-name";
    author.textContent = review.author_name;
    date.className = "review-admin-date";
    date.textContent = Number.isNaN(createdAt.getTime()) ? "—" : createdAt.toLocaleDateString("uz-UZ");
    rating.className = "review-admin-rating";
    rating.textContent = `${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}`;
    rating.setAttribute("aria-label", `${review.rating} yulduz 5 dan`);
    message.className = "review-admin-message";
    message.textContent = review.message;
    state.className = `review-admin-state ${review.is_approved ? "is-approved" : "is-pending"}`;
    state.textContent = review.is_approved ? "Tasdiqlangan" : "Kutilmoqda";
    actions.className = "review-admin-actions";

    approvalButton.className = "save-row-button";
    approvalButton.type = "button";
    approvalButton.textContent = review.is_approved ? "Yashirish" : "Tasdiqlash";
    approvalButton.addEventListener("click", async () => {
      approvalButton.disabled = true;
      const updateResult = await runDatabaseRequest(
        client.from("reviews").update({ is_approved: !review.is_approved }).eq("id", review.id),
        "Fikr holatini o‘zgartirib bo‘lmadi"
      );
      if (!updateResult) {
        approvalButton.disabled = false;
        return;
      }

      if (await refreshReviews()) {
        showStatus(review.is_approved ? "Fikr saytdan yashirildi." : "Fikr saytda ko‘rinishi uchun tasdiqlandi.", false);
      }
    });

    deleteButton.className = "danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "O‘chirish";
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm(`${review.author_name} ismli foydalanuvchining fikrini o‘chirasizmi?`)) {
        return;
      }

      deleteButton.disabled = true;
      const deleteResult = await runDatabaseRequest(
        client.from("reviews").delete().eq("id", review.id),
        "Fikrni o‘chirib bo‘lmadi"
      );
      if (!deleteResult) {
        deleteButton.disabled = false;
        return;
      }

      if (await refreshReviews()) {
        showStatus("Fikr o‘chirildi.", false);
      }
    });

    actions.append(approvalButton, deleteButton);
    const authorCell = makeCell(author);
    authorCell.append(date);
    row.append(
      authorCell,
      makeCell(rating),
      makeCell(message),
      makeCell(state),
      makeCell(actions)
    );
    reviewRows.append(row);
  });
}

async function refreshStudents() {
  const [studentResult, membershipResult] = await Promise.all([
    runDatabaseRequest(
      client.from("students")
        .select("id, full_name, phone, course_id, auth_user_id, account_code, login_id")
        .order("full_name"),
      "O‘quvchilarni yuklab bo‘lmadi"
    ),
    runDatabaseRequest(
      client.from("student_group_memberships").select("student_id, group_id"),
      "O‘quvchilar guruhlarini yuklab bo‘lmadi"
    )
  ]);
  if (!studentResult || !membershipResult) {
    return false;
  }

  const groupByStudent = new Map(
    membershipResult.data.map((membership) => [membership.student_id, membership.group_id])
  );
  students = studentResult.data.map((student) => ({
    ...student,
    group_id: groupByStudent.get(student.id) || null
  }));
  renderGroups();
  renderStudents();
  return true;
}

async function refreshGroups() {
  const [groupsResult, teachersResult] = await Promise.all([
    runDatabaseRequest(
      client.from("student_groups")
        .select("id, name, level, course_id")
        .order("name"),
      "O‘quv guruhlarini yuklab bo‘lmadi"
    ),
    runDatabaseRequest(
      client.from("student_group_teachers").select("group_id, teacher_user_id"),
      "Guruh ustozlarini yuklab bo‘lmadi"
    )
  ]);
  if (!groupsResult || !teachersResult) {
    return false;
  }
  studentGroups = groupsResult.data;
  groupTeachers = teachersResult.data;
  refreshLearningTaskGroupOptions();
  refreshAttendanceGroupOptions();
  renderGroups();
  return true;
}

async function refreshManagedAccounts() {
  const result = await runDatabaseRequest(
    client.from("profiles")
      .select("id, full_name, role, account_code, auth_email, login_id")
      .eq("is_provisioned", true)
      .order("created_at", { ascending: false }),
    "Yaratilgan hisoblarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }
  managedAccounts = result.data;
  renderGroups();
  renderManagedAccounts();
  return true;
}

async function refreshCourseTeachers() {
  if (courses.length === 0) {
    courseTeachers = [];
    renderCourseAdmin();
    return true;
  }

  const result = await runDatabaseRequest(
    client.from("teachers")
      .select("id, course_id, full_name, description, photo_url, sort_order, is_active")
      .in("course_id", courses.map((course) => course.id))
      .order("sort_order"),
    "Ustozlarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  courseTeachers = result.data;
  renderCourseAdmin();
  return true;
}

async function refreshCourseHomework() {
  const result = await runDatabaseRequest(
    client.from("learning_tasks")
      .select("id, course_id, group_id, module_name, task_type, title, description, coin_reward, is_published, created_at")
      .in("task_type", ["homework", "text", "quiz"])
      .order("created_at", { ascending: false }),
    "Uy vazifalarini yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  courseHomeworkTasks = result.data;
  courses.forEach((course) => {
    const section = courseAdminList.querySelector(
      `.course-admin-card[data-course-id="${course.id}"] .course-admin-homework`
    );
    if (section) {
      renderCourseHomeworkSection(course, section);
    }
  });
  return true;
}

async function refreshAttendance() {
  const result = await runDatabaseRequest(
    client.from("attendance").select("student_id, status").eq("attendance_date", attendanceDateInput.value),
    "Davomatni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  attendanceRecords = result.data;
  renderAttendance();
  return true;
}

async function refreshPayments() {
  const result = await runDatabaseRequest(
    client.from("payments").select("student_id, amount, status").eq("payment_month", monthDate(paymentMonthInput.value)),
    "To‘lovlarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  paymentRecords = result.data;
  renderPayments();
  return true;
}

async function refreshReviews() {
  const result = await runDatabaseRequest(
    client.from("reviews")
      .select("id, author_name, rating, message, is_approved, created_at")
      .order("created_at", { ascending: false }),
    "Fikrlarni yuklab bo‘lmadi"
  );
  if (!result) {
    return false;
  }

  reviewRecords = result.data;
  renderReviews();
  return true;
}

async function refreshStats() {
  const [attendanceResult, paymentResult] = await Promise.all([
    runDatabaseRequest(client
      .from("attendance")
      .select("status")
      .eq("attendance_date", localDate(new Date())), "Statistikani yuklab bo‘lmadi"),
    runDatabaseRequest(client
      .from("payments")
      .select("student_id, status")
      .eq("payment_month", monthDate(localMonth(new Date()))), "Statistikani yuklab bo‘lmadi")
  ]);

  if (!attendanceResult || !paymentResult) {
    return false;
  }

  const attendedCount = attendanceResult.data.filter(
    (record) => record.status === "present" || record.status === "late"
  ).length;
  const paidStudentIds = new Set(
    paymentResult.data.filter((record) => record.status === "paid").map((record) => record.student_id)
  );
  const unpaidCount = students.filter((student) => !paidStudentIds.has(student.id)).length;

  document.querySelector("#stat-students").textContent = String(students.length);
  document.querySelector("#stat-attendance").textContent = String(attendedCount);
  document.querySelector("#stat-unpaid").textContent = String(unpaidCount);
  return true;
}

async function refreshAll() {
  const groupsLoaded = await refreshGroups();
  if (!groupsLoaded) {
    return false;
  }
  const results = await Promise.all([
    refreshStudents(),
    refreshManagedAccounts(),
    refreshAttendance(),
    refreshPayments(),
    refreshStats()
  ]);
  return results.every(Boolean);
}

async function initializeAdmin(user) {
  const profileResult = await runDatabaseRequest(
    client.from("profiles").select("role, is_teacher_approved").eq("id", user.id).maybeSingle(),
    "Admin profilini tekshirib bo‘lmadi"
  );
  if (!profileResult) {
    showLoginError(adminStatus.textContent);
    return false;
  }

  const profile = profileResult.data;
  isAdmin = profile?.role === "admin";
  const isApprovedTeacher = profile?.role === "teacher" && profile.is_teacher_approved === true;
  if (!isAdmin && !isApprovedTeacher) {
    showLoginError("Bu hisobda admin yoki tasdiqlangan ustoz huquqi yo‘q.");
    return false;
  }

  const teacherTableColumns = {
    courses: "id",
    learning_tasks: "id, group_id, module_name",
    learning_questions: "id",
    homework_submissions: "id",
    student_coin_transactions: "id"
  };
  if (!(await verifyRequiredTables(isAdmin ? requiredTableColumns : teacherTableColumns))) {
    return false;
  }

  const coursesResult = await runDatabaseRequest(
    client.from("courses").select("id, title, category_label").eq("is_published", true).order("sort_order"),
    "Fanlarni yuklab bo‘lmadi"
  );
  if (!coursesResult) {
    showLoginError(adminStatus.textContent);
    return false;
  }

  courses = coursesResult.data;
  currentUserId = user.id;
  if (isAdmin) {
    if (!(await refreshCourseTeachers())) {
      showLoginError(adminStatus.textContent);
      return false;
    }
    fillCourseOptions(groupCourseInput, false);
    fillCourseOptions(studentCourseFilter, true);
    fillCourseOptions(attendanceCourseFilter, true);
    fillCourseOptions(paymentCourseFilter, true);
    fillCourseOptions(learningCourseInput, false);
    fillCourseOptions(courseLessonCourseInput, false);
    groupForm.querySelector('button[type="submit"]').disabled = courses.length === 0;
  } else {
    document.querySelectorAll('.admin-tab:not([data-view="learning"])').forEach((tab) => {
      tab.hidden = true;
    });
    document.querySelector(".stats-grid").hidden = true;
    learningTaskForm.hidden = true;
    courseLessonPanel.hidden = true;
    document.querySelector(".learning-admin-tasks").hidden = true;
    teacherApprovalPanel.hidden = true;
  }

  showAdminApp();
  if (isAdmin) {
    await refreshAll();
  } else {
    document.querySelector('.admin-tab[data-view="learning"]').click();
  }
  if (courses.length === 0) {
    showStatus("Supabase’da nashr qilingan fanlar topilmadi.", true);
  }
  return true;
}

async function handleLogin(event) {
  event.preventDefault();
  if (!client) {
    showLoginError(window.maxEduSupabaseError || "Supabase ulanishi sozlanmagan.");
    return;
  }

  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  loginError.hidden = true;
  let loginResult;
  try {
    loginResult = await client.auth.signInWithPassword({
      email: loginEmail.value.trim(),
      password: loginPassword.value
    });
  } catch (error) {
    console.error("Supabase Auth orqali kirib bo‘lmadi:", error);
    showLoginError("Kirishda tarmoq xatosi yuz berdi.");
    submitButton.disabled = false;
    return;
  }
  submitButton.disabled = false;

  if (loginResult.error) {
    console.error("Supabase Auth orqali kirib bo‘lmadi:", loginResult.error);
    showLoginError(`Kirish amalga oshmadi: ${loginResult.error.message}`);
    loginPassword.focus();
    return;
  }

  loginForm.reset();
  try {
    const initialized = await initializeAdmin(loginResult.data.user);
    if (!initialized) {
      logoutButton.hidden = false;
    }
  } catch (error) {
    console.error("Admin panelini ochib bo‘lmadi:", error);
    showLoginError("Admin panelini ochib bo‘lmadi. Hisob sessiyasi saqlangan.");
    logoutButton.hidden = false;
  }
}

loginForm.addEventListener("submit", handleLogin);

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  const error = await signOut();
  logoutButton.disabled = false;
  if (error) {
    showStatus(error, true);
    return;
  }

  showLogin();
  loginError.hidden = true;
  loginEmail.focus();
});

document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", async () => {
    activeView = tab.dataset.view;
    document.querySelectorAll(".admin-tab").forEach((button) => {
      const isSelected = button === tab;
      button.classList.toggle("is-active", isSelected);
      if (isSelected) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    document.querySelectorAll(".admin-view").forEach((view) => {
      view.hidden = view.id !== `${activeView}-view`;
    });
    pageTitle.textContent = viewTitles[activeView];
    if (activeView === "courses") {
      await Promise.all([refreshCourseTeachers(), refreshCourseHomework()]);
    } else if (activeView === "groups") {
      await Promise.all([refreshGroups(), refreshStudents(), refreshManagedAccounts()]);
    } else if (activeView === "attendance") {
      await refreshAttendance();
    } else if (activeView === "payments") {
      await refreshPayments();
    } else if (activeView === "reviews") {
      await refreshReviews();
    } else if (activeView === "landing") {
      await refreshSiteContent();
    } else if (activeView === "learning") {
      await loadLearningAdminView();
    }
  });
});

siteContentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin) {
    showSiteContentStatus("Faqat administrator landing matnlarini tahrirlay oladi.", true);
    return;
  }

  const updates = Array.from(siteContentFields.querySelectorAll("textarea")).map((textarea) => ({
    content_key: textarea.name,
    label: siteContentLabels[textarea.name] || textarea.name,
    content_value: textarea.value.trim(),
    updated_at: new Date().toISOString(),
    updated_by: currentUserId
  }));
  const submitButton = siteContentForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  const result = await runDatabaseRequest(
    client.from("site_content").upsert(updates, { onConflict: "content_key" }),
    "Landing matnlarini saqlab bo‘lmadi"
  );
  submitButton.disabled = false;
  if (result) {
    showSiteContentStatus("Landing matnlari Supabase’da saqlandi.");
  } else {
    showSiteContentStatus(adminStatus.textContent, true);
  }
});

document.querySelector("#add-learning-question").addEventListener("click", addLearningQuestionEditor);
learningTaskTypeInput.addEventListener("change", updateLearningTaskType);
updateLearningTaskType();

courseLessonForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin) {
    showCourseLessonStatus("Dars faylini faqat administrator ulay oladi.", true);
    return;
  }

  const course = courses.find((item) => item.id === courseLessonCourseInput.value);
  const file = courseLessonFileInput.files?.[0];
  if (!course || !file) {
    showCourseLessonStatus("Fan va HTML dars faylini tanlang.", true);
    return;
  }
  if (!/\.html?$/i.test(file.name) || file.size === 0 || file.size > 10 * 1024 * 1024) {
    showCourseLessonStatus("Faqat bo‘sh bo‘lmagan HTML fayl yuklang (10 MB gacha).", true);
    return;
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${course.id}/${Date.now()}-${safeFileName}`;
  const submitButton = courseLessonForm.querySelector('button[type="submit"]');
  const previousLesson = courseLessons.find((lesson) => lesson.course_id === course.id);
  submitButton.disabled = true;
  showCourseLessonStatus("Dars fayli yuklanmoqda...");

  let uploadResult;
  try {
    uploadResult = await client.storage.from(LESSON_BUCKET).upload(filePath, file, {
      contentType: "text/html",
      upsert: false
    });
  } catch (error) {
    console.error("Dars faylini yuklab bo‘lmadi:", error);
    showCourseLessonStatus("Dars faylini yuklashda tarmoq xatosi yuz berdi.", true);
    submitButton.disabled = false;
    return;
  }
  if (uploadResult.error) {
    console.error("Dars faylini yuklab bo‘lmadi:", uploadResult.error);
    showCourseLessonStatus(`Dars faylini yuklab bo‘lmadi: ${uploadResult.error.message}`, true);
    submitButton.disabled = false;
    return;
  }

  const saveResult = await runDatabaseRequest(
    client.from("course_lessons").upsert({
      course_id: course.id,
      file_name: file.name,
      file_path: filePath,
      updated_by: currentUserId,
      updated_at: new Date().toISOString()
    }, { onConflict: "course_id" }),
    "Darsni fanga ulab bo‘lmadi"
  );
  if (!saveResult) {
    let cleanupMessage = "";
    try {
      const cleanupResult = await client.storage.from(LESSON_BUCKET).remove([filePath]);
      if (cleanupResult.error) {
        console.error("Yuklangan, lekin ulanmagan faylni tozalab bo‘lmadi:", cleanupResult.error);
        cleanupMessage = " Yuklangan faylni tozalash ham amalga oshmadi.";
      }
    } catch (error) {
      console.error("Yuklangan, lekin ulanmagan faylni tozalab bo‘lmadi:", error);
      cleanupMessage = " Yuklangan faylni tozalash ham amalga oshmadi.";
    }
    showCourseLessonStatus(`${adminStatus.textContent}${cleanupMessage}`, true);
    submitButton.disabled = false;
    return;
  }

  let cleanupWarning = "";
  if (previousLesson?.file_path) {
    try {
      const cleanupResult = await client.storage.from(LESSON_BUCKET).remove([previousLesson.file_path]);
      if (cleanupResult.error) {
        console.error("Eski dars faylini o‘chirib bo‘lmadi:", cleanupResult.error);
        cleanupWarning = " Eski faylni o‘chirish amalga oshmadi.";
      }
    } catch (error) {
      console.error("Eski dars faylini o‘chirib bo‘lmadi:", error);
      cleanupWarning = " Eski faylni o‘chirish amalga oshmadi.";
    }
  }
  courseLessonForm.reset();
  const refreshed = await refreshCourseLessons();
  showCourseLessonStatus(
    refreshed
      ? `${course.title} dars fayli saqlandi va fan sahifasiga ulandi.${cleanupWarning}`
      : `Dars fayli saqlandi, ammo ro‘yxatni yangilab bo‘lmadi.${cleanupWarning}`,
    !refreshed || Boolean(cleanupWarning)
  );
  submitButton.disabled = false;
});

learningTaskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin) {
    showLearningAdminFormStatus("Faqat administrator yangi vazifa qo‘sha oladi.", true);
    return;
  }

  const courseId = learningCourseInput.value;
  const taskType = learningTaskTypeInput.value;
  const moduleName = learningTaskModuleInput.value.trim();
  const groupId = learningTaskGroupInput.value || null;
  const title = learningTaskTitleInput.value.trim();
  const description = learningTaskDescriptionInput.value.trim();
  const correctAnswer = learningHomeworkAnswerInput.value.trim();
  const reward = Number(learningTaskRewardInput.value);
  const questions = taskType === "quiz" ? collectLearningQuestions() : [];

  if (!courses.some((course) => course.id === courseId)) {
    showLearningAdminFormStatus("Fanni tanlang.", true);
    learningCourseInput.focus();
    return;
  }
  if (!title || !moduleName || !description || !Number.isInteger(reward) || reward < 1 || reward > 100) {
    showLearningAdminFormStatus("Nom, modul, ko‘rsatma va 1–100 oralig‘idagi coin miqdorini tekshiring.", true);
    return;
  }
  if (taskType === "homework" && !correctAnswer) {
    showLearningAdminFormStatus("Uy vazifasi uchun to‘g‘ri javobni kiriting.", true);
    learningHomeworkAnswerInput.focus();
    return;
  }
  if (taskType === "quiz" && (
    questions.length === 0
    || questions.some((question) =>
      !question.prompt
      || question.options.length !== 4
      || question.options.some((option) => !option)
      || question.correct_option < 1
      || question.correct_option > 4)
  )) {
    showLearningAdminFormStatus("Har bir test savolida savol matni, 4 ta javob va to‘g‘ri variantni kiriting.", true);
    return;
  }

  const submitButton = learningTaskForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showLearningAdminFormStatus("");
  const result = await runDatabaseRequest(
    client.rpc("create_learning_task", {
      p_course_id: courseId,
      p_task_type: taskType,
      p_title: title,
      p_description: description,
      p_coin_reward: reward,
      p_questions: questions,
      p_correct_answer: taskType === "homework" ? correctAnswer : null,
      p_group_id: groupId,
      p_module_name: moduleName
    }),
    "Vazifani yaratib bo‘lmadi"
  );
  submitButton.disabled = false;
  if (!result) {
    showLearningAdminFormStatus(adminStatus.textContent, true);
    return;
  }

  learningTaskForm.reset();
  refreshLearningTaskGroupOptions();
  learningQuestionEditorList.replaceChildren();
  updateLearningTaskType();
  showLearningAdminFormStatus("Vazifa Supabase’da saqlandi va fan sahifasida ko‘rinadi.");
  await Promise.all([refreshLearningAdminTasks(), refreshHomeworkReviews()]);
});

learningCourseInput.addEventListener("change", refreshLearningTaskGroupOptions);

groupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = groupNameInput.value.trim();
  const level = groupLevelInput.value.trim();
  const courseId = groupCourseInput.value;
  if (!name || !level || !courses.some((course) => course.id === courseId)) {
    showStatus("Guruh nomi, darajasi va fanini to‘ldiring.", true);
    return;
  }

  const submitButton = groupForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  const result = await runDatabaseRequest(
    client.from("student_groups").insert({ name, level, course_id: courseId }),
    "Guruh yaratib bo‘lmadi"
  );
  submitButton.disabled = false;
  if (!result) {
    return;
  }

  groupForm.reset();
  if (await refreshGroups()) {
    renderStudents();
    showStatus(`${name} guruhi (${level}) yaratildi.`, false);
  }
});

accountForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showAccountFormStatus("");

  if (!isAdmin) {
    showAccountFormStatus("Hisobni faqat admin yarata oladi.", true);
    return;
  }
  if (
    !window.supabase
    || typeof window.supabase.createClient !== "function"
    || !window.MAX_EDU_SUPABASE_URL
    || !window.MAX_EDU_SUPABASE_PUBLISHABLE_KEY
  ) {
    showAccountFormStatus("Hisob yaratish sozlamasi mavjud emas. Admin bilan bog‘laning.", true);
    return;
  }

  const fullName = accountNameInput.value.trim();
  const email = accountEmailInput.value.trim().toLowerCase();
  const password = accountPasswordInput.value;
  const role = accountRoleInput.value;
  const groupId = role === "student" ? accountGroupInput.value : "";
  const group = studentGroups.find((item) => item.id === groupId);

  if (fullName.length < 2 || fullName.length > 80) {
    showAccountFormStatus("Ism 2–80 belgidan iborat bo‘lishi kerak.", true);
    accountNameInput.focus();
    return;
  }
  if (password.length < 8 || password.length > 72) {
    showAccountFormStatus("Parol 8–72 belgidan iborat bo‘lishi kerak.", true);
    accountPasswordInput.focus();
    return;
  }
  if (role === "student" && !group) {
    showAccountFormStatus("O‘quvchi uchun guruh tanlang.", true);
    accountGroupInput.focus();
    return;
  }

  accountFormSubmit.disabled = true;
  try {
    const signupClient = window.supabase.createClient(
      window.MAX_EDU_SUPABASE_URL,
      window.MAX_EDU_SUPABASE_PUBLISHABLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
    );
    const { data, error } = await signupClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          registration_source: "admin"
        }
      }
    });

    if (error) {
      console.error("Admin hisob yarata olmadi:", error);
      let message = "Hisob yaratilmadi. Email va parolni tekshirib, qayta urinib ko‘ring.";
      if (/already registered|already exists/i.test(error.message)) {
        message = "Bu email bilan hisob mavjud.";
      } else if (/signups?.*(not allowed|disabled)/i.test(error.message)) {
        message = "Ro‘yxatdan o‘tish Supabase Auth sozlamalarida yoqilmagan.";
      }
      showAccountFormStatus(message, true);
      return;
    }
    if (!data?.user || data.user.identities?.length === 0) {
      showAccountFormStatus("Bu email bilan hisob mavjud yoki hisob yaratish tasdiqlanmadi.", true);
      return;
    }

    const { data: profile, error: profileError } = await client
      .from("profiles")
      .update({
        full_name: fullName,
        role,
        auth_email: email,
        is_provisioned: true
      })
      .eq("id", data.user.id)
      .select("account_code")
      .single();
    if (profileError || !profile) {
      console.error("Yangi hisob profilini saqlab bo‘lmadi:", profileError);
      showAccountFormStatus(
        "Auth hisobi yaratildi, lekin profil sozlanmadi. Shu email bilan qayta yaratmang; Supabase profil sozlamasini tekshiring.",
        true
      );
      return;
    }

    if (role === "student" && group) {
      const { data: student, error: studentError } = await client
        .from("students")
        .insert({
          full_name: fullName,
          phone: accountPhoneInput.value.trim() || null,
          course_id: group.course_id,
          auth_user_id: data.user.id,
          account_code: profile.account_code,
          login_id: null
        })
        .select("id")
        .single();
      if (studentError || !student) {
        console.error("Yangi o‘quvchini ro‘yxatga qo‘shib bo‘lmadi:", studentError);
        showAccountFormStatus(
          "Hisob yaratildi, lekin o‘quvchilar ro‘yxatiga qo‘shilmadi. Hisoblar jadvalini tekshiring va bu email bilan qayta hisob yaratmang.",
          true
        );
        await refreshManagedAccounts();
        return;
      }

      const { error: membershipError } = await client
        .from("student_group_memberships")
        .insert({ student_id: student.id, group_id: group.id });
      if (membershipError) {
        console.error("Yangi o‘quvchini guruhga biriktirib bo‘lmadi:", membershipError);
        showAccountFormStatus(
          "Hisob va o‘quvchi yaratildi, ammo guruhga biriktirish muvaffaqiyatsiz tugadi. O‘quvchilar ro‘yxatidan guruhni tanlab saqlang.",
          true
        );
        await Promise.all([refreshStudents(), refreshManagedAccounts()]);
        return;
      }
    }

    accountForm.reset();
    updateAccountRoleFields();
    const accountType = role === "teacher" ? "ustoz" : "o‘quvchi";
    showAccountFormStatus(
      `${accountType} hisobi yaratildi. ID: ${profile.account_code}; Email: ${email}; Parol: ${password}. Email tasdiqlash yoqilgan bo‘lsa, foydalanuvchi emailini tasdiqlashi kerak.`
    );
    await Promise.all([refreshStudents(), refreshManagedAccounts()]);
  } catch (error) {
    console.error("Admin hisob yaratishda xatolik:", error);
    showAccountFormStatus(
      "Ulanishda muammo yuz berdi. Hisob yaratilgan bo‘lishi mumkin; qayta urinishdan oldin hisoblar jadvalini tekshiring.",
      true
    );
  } finally {
    accountFormSubmit.disabled = false;
  }
});

studentCourseFilter.addEventListener("change", renderStudents);
attendanceCourseFilter.addEventListener("change", () => {
  const selectedGroup = studentGroups.find((group) => group.id === attendanceGroupFilter.value);
  if (selectedGroup && selectedGroup.course_id !== attendanceCourseFilter.value) {
    attendanceGroupFilter.value = "all";
  }
  renderAttendance();
});
attendanceGroupFilter.addEventListener("change", () => {
  const selectedGroup = studentGroups.find((group) => group.id === attendanceGroupFilter.value);
  if (selectedGroup) {
    attendanceCourseFilter.value = selectedGroup.course_id;
  }
  renderAttendance();
});
paymentCourseFilter.addEventListener("change", renderPayments);
attendanceDateInput.addEventListener("change", refreshAttendance);
paymentMonthInput.addEventListener("change", refreshPayments);

const today = new Date();
attendanceDateInput.value = localDate(today);
paymentMonthInput.value = localMonth(today);

if (!client) {
  showLoginError(window.maxEduSupabaseError || "Supabase ulanishi sozlanmagan.");
} else {
  client.auth.getSession().then(async ({ data, error }) => {
    if (error) {
      console.error("Supabase sessiyasini tekshirib bo‘lmadi:", error);
      showLoginError(`Sessiyani tekshirib bo‘lmadi: ${error.message}`);
      return;
    }

    if (!data.session) {
      return;
    }

    const initialized = await initializeAdmin(data.session.user);
    if (!initialized) {
      logoutButton.hidden = false;
    }
  }).catch((error) => {
    console.error("Supabase sessiyasini tekshirishda xato:", error);
    showLoginError("Sessiyani tekshirishda tarmoq xatosi yuz berdi.");
    logoutButton.hidden = false;
  });
}
