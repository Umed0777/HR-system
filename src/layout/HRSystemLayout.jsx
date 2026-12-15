import {
  Button,
  Layout,
  Menu,
  Modal,
  Collapse,
  Typography,
  Badge,
} from "antd";

import {
  ApartmentOutlined,
  CheckSquareOutlined,
  ClusterOutlined,
  FormOutlined,
  IdcardOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  TeamOutlined,
  DashboardOutlined,
  FileTextOutlined,
  VideoCameraOutlined,
  FilePdfOutlined,
  BarsOutlined,
  BarChartOutlined,
  MessageOutlined,
  QuestionCircleOutlined,
  LogoutOutlined,
  GlobalOutlined,
  BellOutlined,
  BookOutlined,
  HistoryOutlined,
  ReadOutlined,
  UserOutlined,
  AuditOutlined,
  FileSearchOutlined,
} from "@ant-design/icons";

import { useEffect, useState, useMemo, useCallback } from "react";

import { Outlet, useNavigate, useLocation } from "react-router-dom";

import logo from "../assets/ActivUpdate.png";

// ==========================================
// ZUSTAND NOTIFICATION STORE
// ==========================================
import { useUserNotificationStore } from "../store/useUserNotification";

// ==========================================
// ТРЕКЕР АКТИВНОСТИ (переходы + клики -> POST /api/activity/track)
// ==========================================
import useActivityTracker from "../store/useActivityTracker";

const { Sider, Content } = Layout;
const { Paragraph } = Typography;
const { Panel } = Collapse;

export const HRSystemLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [openKeys, setOpenKeys] = useState([]);
  const [initialized, setInitialized] = useState(false);

  const [faqOpen, setFaqOpen] = useState(false);

  // ==========================================
  // ZUSTAND USERS (для счётчика на колокольчике)
  // ==========================================
  // eslint-disable-next-line no-unused-vars
  const { users, fetchUsers } = useUserNotificationStore();

  const [language, setLanguage] = useState(
    localStorage.getItem("language") || "ru",
  );

  const navigate = useNavigate();
  const location = useLocation();

  // ==========================================
  // ACTIVITY TRACKER
  // ==========================================
  useActivityTracker();

  // ==========================================
  // TRANSLATIONS
  // ==========================================

  const translations = {
    ru: {
      loading: "Загрузка...",
      systemTitle: "Система управления HR",

      administration: "Администрирование",
      management: "Управление",
      position: "Должность",
      department: "Отдел",
      employees: "Сотрудники",

      knowledgeBase: "База знаний",
      videoLessons: "ВидеоУрок",
      documentation: "Документация",

      testing: "Тестирование",
      tests: "Тесты",
      surveys: "Опросы",
      surveyResults: "Результаты опросов",
      testResults: "Результаты тестов",
      testHistory: "История стажеров",

      news: "Новости",
      myArticles: "Мои статьи",
      chat: "Чат",
      activity: "Активность",
      audit: "Аудит",
      notifications: "Аккаунты",
      courseCatalog: "Каталог курсов",
      logout: "Выйти",

      faq: "FAQ",
      faqTitle: "Руководство по базе знаний Банка",
      close: "Закрыть",

      faqQuestions: [
        {
          question: "Что такое База знаний (БЗ)?",
          answer:
            "Это единая цифровая библиотека нашего Банка. Здесь хранятся все актуальные инструкции, регламенты, шаблоны документов, ответы на частые вопросы и полезные материалы для работы.",
        },
        {
          question: "Зачем мне ею пользоваться?",
          answer:
            "Чтобы экономить время. Вместо того чтобы искать документы на общих дисках или отвлекать коллег вопросами в чатах, вы можете найти проверенную и актуальную информацию самостоятельно за пару кликов.",
        },
        {
          question: "Как войти в систему?",
          answer:
            "Для входа вам не нужно придумывать новый пароль или проходить регистрацию. Вход в систему осуществляется через логин и пароль от вашего рабочего компьютера.",
        },
        {
          question:
            "Я нашел ошибку или устаревшую информацию в Базе Знаний. Что делать?",
          answer: "Напишите по адресу OKevorkova@activbank.tj",
        },
        {
          question:
            "Я хочу добавить новую статью или полезную инструкцию. Как это сделать?",
          answer:
            "Если у вас есть материал, которым стоит поделиться с командой, вышлите его в Службу по управлению человеческими ресурсами.",
        },
        {
          question:
            "Можно ли делиться ссылками на Базу знаний с клиентами или друзьями?",
          answer:
            "База знаний содержит конфиденциальную информацию Банка. Доступ к ней открыт только для действующих сотрудников.",
        },
        {
          question: "Что находится в разделе «ВидеоУрок»?",
          answer:
            "В этом подразделе собраны обучающие видеоролики, записи вебинаров и видеоинструкции.",
        },
        {
          question: "Что искать в разделе «Документация»?",
          answer: "Здесь хранятся текстовые файлы, регламенты и инструкции.",
        },
        {
          question: "Будет ли работать База знаний, если отключится интернет?",
          answer: "Да, система работает локально внутри нашей сети.",
        },
        {
          question:
            "Можно ли зайти в Базу знаний из дома или с личного телефона?",
          answer:
            "Нет, доступ к системе возможен только с рабочих компьютеров в офисе.",
        },
        {
          question: "Как каждый раз не вводить цифры адреса в браузере?",
          answer: "Сохраните страницу в закладки браузера.",
        },
        {
          question: "Что значат красные звёздочки * возле некоторых полей?",
          answer: "Это знак обязательного поля.",
        },
      ],
    },

    tj: {
      loading: "Боргир шуда истодааст...",
      systemTitle: "Системаи идоракунии HR",

      administration: "Идоракунӣ",
      management: "Идоракунӣ",
      position: "Вазифа",
      department: "Шуъба",
      employees: "Кормандон",

      knowledgeBase: "Пойгоҳи дониш",
      videoLessons: "Дарсҳои видеоӣ",
      documentation: "Ҳуҷҷатгузорӣ",

      testing: "Санҷиш",
      tests: "Тестҳо",
      surveys: "Пурсишҳо",
      surveyResults: "Натиҷаҳои пурсишҳо",
      testResults: "Натиҷаҳои тестҳо",
      testHistory: "Таърихи супоридан",

      news: "Хабарҳо",
      myArticles: "Мақолаҳои ман",
      chat: "Чат",
      activity: "Фаъолият",
      audit: "Аудит",
      notifications: "Аккаунтҳо",

      logout: "Баромадан",
      courseCatalog: "Феҳристи курсҳо",
      faq: "FAQ",
      faqTitle: "Роҳнамо оид ба Пойгоҳи донишҳои Бонк",
      close: "Пӯшидан",

      faqQuestions: [
        {
          question: "Пойгоҳи дониш (ПД) чист?",
          answer: "Ин китобхонаи ягонаи рақамии Бонки мо мебошад.",
        },
        {
          question: "Чаро ман бояд аз он истифода барам?",
          answer: "Барои сарфа кардани вақт ва пайдо кардани маълумоти зарурӣ.",
        },
        {
          question: "Чӣ тавр ба система ворид шудан мумкин аст?",
          answer:
            "Воридшавӣ тавассути логин ва рамзи компютери корӣ анҷом дода мешавад.",
        },
        {
          question:
            "Ман дар Пойгоҳи донишҳо хато ё маълумоти кӯҳнашударо пайдо кардам. Чӣ кор кунам?",
          answer: "Ба суроғаи OKevorkova@activbank.tj хабар фиристед.",
        },
        {
          question: "Мехоҳам ҳуҷҷати нав ё дастури муфид илова кунам.",
          answer:
            "Маводро ба Хадамоти идоракунии захираҳои инсонӣ ирсол намоед.",
        },
        {
          question:
            "Оё ман метавонам Пойгоҳи донишҳоро бо муштариён мубодила кунам?",
          answer: "Не, маълумот махфӣ мебошад.",
        },
        {
          question: "Дар бахши «Видео Дарс» чӣ мавод ҷой дода шудааст?",
          answer:
            "Дар ин бахш наворҳои омӯзишӣ ва дастурҳои видеоӣ ҷой дода шудаанд.",
        },
        {
          question: "Дар бахши «Ҳуҷҷатгузорӣ» чиро бояд ҷустуҷӯ кард?",
          answer: "Дар ин бахш ҳуҷҷатҳо ва дастурҳо нигоҳ дошта мешаванд.",
        },
        {
          question: "Агар интернет қатъ шавад, пойгоҳи донишҳо кор мекунад?",
          answer: "Бале, система дар дохили шабакаи локалӣ фаъолият мекунад.",
        },
        {
          question: "Оё аз хона ба Пойгоҳи донишҳо ворид шудан мумкин аст?",
          answer: "Не, дастрасӣ аз шабакаи дохилии Бонк мебошад.",
        },
        {
          question: "Чӣ кор кунам, то ҳар дафъа рақами суроғаро ворид накунам?",
          answer: "Саҳифаро дар bookmarks браузер нигоҳ доред.",
        },
        {
          question: "Ситорачаҳои сурх чӣ маъно доранд?",
          answer: "Ин нишонаи майдони ҳатмӣ мебошад.",
        },
      ],
    },
  };

  const t = translations[language];

  const roles = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("roles") || "[]");
    } catch {
      return [];
    }
  }, []);

  const isAdmin = roles.includes("Admin") || roles.includes("SuperAdmin");
  const isBasic = roles.includes("Basic") && !isAdmin;

  // ==========================================
  // AUTH
  // ==========================================

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
    } else {
      setInitialized(true);
    }
  }, [navigate]);

  // ==========================================
  // OPEN MENU
  // ==========================================

  useEffect(() => {
    if (!initialized) return;

    const path = location.pathname;

    const newOpenKeys = [];

    if (
      [
        "/department",
        "/position",
        "/subdepartment",
        "/employee",
        "/activity",
        "/notifications",
        "/audit",
      ].includes(path)
    ) {
      newOpenKeys.push("administration");
    }

    if (
      [
        "/announcement",
        "/video-lessons",
        "/documentation",
        "/course-catalog",
      ].includes(path)
    ) {
      newOpenKeys.push("announcement");
    }

    if (
      [
        "/test",
        "/test-taking",
        "/test-history",
        "/surveys",
        "/survey-results",
      ].includes(path)
    ) {
      newOpenKeys.push("testing");
    }

    setOpenKeys(newOpenKeys);
  }, [location.pathname, initialized]);

  // ==========================================
  // LOAD USERS (для счётчика на колокольчике)
  // ==========================================

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;

    try {
      await fetchUsers();
    } catch (error) {
      console.error("Ошибка загрузки пользователей:", error);
    }
  }, [isAdmin, fetchUsers]);

  useEffect(() => {
    if (!initialized || !isAdmin) {
      return;
    }

    loadUsers();

    // Обновляем счётчик каждые 30 секунд
    const interval = setInterval(() => {
      loadUsers();
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, [initialized, isAdmin, loadUsers]);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("roles");
    localStorage.removeItem("user");
    localStorage.removeItem("login");

    navigate("/login", { replace: true });
  };

  // ==========================================
  // LANGUAGE
  // ==========================================

  const handleLanguageChange = (lang) => {
    setLanguage(lang);

    localStorage.setItem("language", lang);
    // страницы тестов/опросов/уведомлений подписаны на эти события
    window.dispatchEvent(new CustomEvent("languagechange", { detail: lang }));
    window.dispatchEvent(
      new CustomEvent("app-language-change", { detail: lang }),
    );
  };

  // ==========================================
  // FAQ
  // ==========================================

  const handleFAQ = () => {
    setFaqOpen(true);
  };

  // ==========================================
  // MENU
  // ==========================================

  const menuItems = useMemo(() => {
    const items = [];

    // «Новости» — для всех (Basic только читает)
    const newsItem = {
      key: "/article",
      icon: <ReadOutlined />,
      label: t.news,
    };

    // «Мои статьи» — только Admin / SuperAdmin
    const myArticlesItem = {
      key: "/my-articles",
      icon: <UserOutlined />,
      label: t.myArticles,
    };

    // ========================================
    // ADMIN / SUPERADMIN
    // ========================================

    if (isAdmin) {
      items.push(
        {
          key: "administration",
          icon: <DashboardOutlined />,
          label: t.administration,

          children: [
            {
              key: "/department",
              icon: <ApartmentOutlined />,
              label: t.management,
            },

            {
              key: "/position",
              icon: <IdcardOutlined />,
              label: t.position,
            },

            {
              key: "/subdepartment",
              icon: <ClusterOutlined />,
              label: t.department,
            },

            {
              key: "/employee",
              icon: <TeamOutlined />,
              label: t.employees,
            },

            // ===== АКТИВНОСТЬ ПОЛЬЗОВАТЕЛЕЙ (только админы) =====
            {
              key: "/activity",
              icon: <AuditOutlined />,
              label: t.activity,
            },

            // ===== УВЕДОМЛЕНИЯ (только админы) =====
            {
              key: "/notifications",
              icon: <BellOutlined />,
              label: t.notifications,
            },

            // ===== АУДИТ ИЗМЕНЕНИЙ (только админы) =====
            {
              key: "/audit",
              icon: <FileSearchOutlined />,
              label: t.audit,
            },
          ],
        },

        {
          key: "announcement",
          icon: <FileTextOutlined />,
          label: t.knowledgeBase,

          children: [
            {
              key: "/video-lessons",
              icon: <VideoCameraOutlined />,
              label: t.videoLessons,
            },

            {
              key: "/documentation",
              icon: <FilePdfOutlined />,
              label: t.documentation,
            },

            {
              key: "/course-catalog",
              icon: <ReadOutlined />,
              label: t.courseCatalog,
            },
          ],
        },

        {
          key: "testing",
          icon: <FormOutlined />,
          label: t.testing,

          children: [
            {
              key: "/test",
              icon: <FormOutlined />,
              label: t.tests,
            },

            {
              key: "/surveys",
              icon: <BarsOutlined />,
              label: t.surveys,
            },

            {
              key: "/survey-results",
              icon: <BarChartOutlined />,
              label: t.surveyResults,
            },

            {
              key: "/test-taking",
              icon: <CheckSquareOutlined />,
              label: t.testResults,
            },

            {
              key: "/test-history",
              icon: <HistoryOutlined />,
              label: t.testHistory,
            },
          ],
        },

        newsItem,
        myArticlesItem,
      );
    }

    // ========================================
    // BASIC
    // ========================================

    if (isBasic) {
      items.push(
        {
          key: "announcement",
          icon: <FileTextOutlined />,
          label: t.knowledgeBase,

          children: [
            {
              key: "/video-lessons",
              icon: <VideoCameraOutlined />,
              label: t.videoLessons,
            },

            {
              key: "/documentation",
              icon: <FilePdfOutlined />,
              label: t.documentation,
            },

            {
              key: "/course-catalog",
              icon: <BookOutlined />,
              label: t.courseCatalog,
            },
          ],
        },

        {
          key: "testing",
          icon: <FormOutlined />,
          label: t.testing,

          children: [
            {
              key: "/test",
              icon: <FormOutlined />,
              label: t.tests,
            },

            {
              key: "/surveys",
              icon: <BarsOutlined />,
              label: t.surveys,
            },
          ],
        },

        newsItem,
      );
    }

    // ========================================
    // CHAT — для всех пользователей
    // ========================================

    items.push({
      key: "/chat",
      icon: <MessageOutlined />,
      label: t.chat,
    });

    return items;
  }, [t, isAdmin, isBasic]);

  // ==========================================
  // SELECTED MENU KEY
  // ==========================================

  // /my-articles и /my-articles/5 -> «Мои статьи»
  // /article и /article/5          -> «Новости»
  const selectedKey = location.pathname.startsWith("/my-articles")
    ? "/my-articles"
    : location.pathname.startsWith("/article")
      ? "/article"
      : location.pathname;

  // ==========================================
  // MENU OPEN
  // ==========================================

  const handleOpenChange = (keys) => {
    setOpenKeys(keys);
  };

  // ==========================================
  // MENU CLICK
  // ==========================================

  const handleMenuClick = ({ key }) => {
    if (key.startsWith("/")) {
      navigate(key);
    }
  };

  // ==========================================
  // INITIAL LOADING
  // ==========================================

  if (!initialized) {
    return (
      <Layout
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg,#4b0000,#8b0000,#c1121f)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100vh",
          }}
        >
          <h2
            style={{
              color: "#fff",
              fontWeight: 600,
            }}
          >
            {t.loading}
          </h2>
        </div>
      </Layout>
    );
  }

  return (
    <>
      <Layout
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg,#4b0000,#8b0000,#c1121f)",
        }}
      >
        {/* ==========================================
            SIDEBAR
        ========================================== */}

        <Sider
          collapsed={collapsed}
          trigger={null}
          width={270}
          collapsedWidth={80}
          style={{
            margin: 15,
            height: "calc(100vh - 30px)",
            borderRadius: 20,
            overflow: "hidden",
            background: "linear-gradient(180deg,#8b0000 0%,#650000 100%)",
            boxShadow: "0 20px 40px rgba(0,0,0,.35)",
            position: "sticky",
            top: 15,
            alignSelf: "flex-start",
          }}
        >
          <div
            style={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* LOGO */}

            <div
              style={{
                height: 90,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: collapsed ? "center" : "space-between",
                padding: "0 6px",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              {/* у картинки большие прозрачные поля — обрезаем их обёрткой */}
              <div
                style={{
                  width: collapsed ? 56 : 120,
                  height: collapsed ? 56 : 80,
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <img
                  src={logo}
                  style={{
                    width: collapsed ? 100 : 220,
                    height: "auto",
                    marginRight: collapsed ? 0 : 30,
                    flexShrink: 0,
                  }}
                  alt="Logo"
                />
              </div>

              {!collapsed && (
                <Button
                  type="text"
                  icon={
                    <MenuFoldOutlined
                      style={{
                        color: "#fff",
                        fontSize: 16,
                      }}
                    />
                  }
                  onClick={() => setCollapsed(true)}
                />
              )}
            </div>

            {/* COLLAPSED */}

            {collapsed && (
              <Button
                type="text"
                icon={
                  <MenuUnfoldOutlined
                    style={{
                      color: "#fff",
                      fontSize: 16,
                    }}
                  />
                }
                onClick={() => setCollapsed(false)}
                style={{
                  margin: "10px auto",
                  flexShrink: 0,
                }}
              />
            )}

            {/* MENU */}

            <div
              style={{
                flex: 1,
                overflowY: "auto",
                overflowX: "hidden",
                paddingBottom: 10,
              }}
            >
              <Menu
                theme="dark"
                mode="inline"
                items={menuItems}
                selectedKeys={[selectedKey]}
                openKeys={openKeys}
                onOpenChange={handleOpenChange}
                onClick={handleMenuClick}
                style={{
                  background: "transparent",
                  border: "none",
                }}
              />
            </div>

            {/* LOGOUT */}

            <div
              style={{
                flexShrink: 0,
                padding: collapsed ? "10px 8px" : "10px 12px",
                borderTop: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              <Button
                type="text"
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                title={collapsed ? t.logout : undefined}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "rgba(255,255,255,0.12)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
                style={{
                  width: "100%",
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: collapsed ? "center" : "flex-start",
                  gap: 10,
                  color: "#fff",
                  fontSize: 14,
                  padding: collapsed ? 0 : "0 16px",
                  border: "1px solid #fff",
                  borderRadius: 10,
                }}
              >
                {!collapsed && t.logout}
              </Button>
            </div>
          </div>
        </Sider>

        {/* ==========================================
            MAIN
        ========================================== */}

        <Layout
          style={{
            background:
              "linear-gradient(135deg,#f8f8f8 0%,#e2e2e2 50%,#cfcfcf 100%)",
            borderRadius: 20,
            boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
          }}
        >
          {/* HEADER */}

          <div
            style={{
              height: 75,
              margin: 15,
              borderRadius: 20,
              background: "rgba(255,255,255,.75)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 20px",
              boxShadow: "0 5px 20px rgba(0,0,0,.08)",
            }}
          >
            {/* TITLE */}

            <h2
              style={{
                margin: 0,
                color: "#ef4444",
                fontWeight: 800,
              }}
            >
              {t.systemTitle}
            </h2>

            {/* HEADER ACTIONS */}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {/* RU */}

              <Button
                danger
                style={{
                  borderRadius: 16,
                  fontWeight: language === "ru" ? 700 : 400,
                }}
                icon={<GlobalOutlined />}
                type={language === "ru" ? "primary" : "default"}
                onClick={() => handleLanguageChange("ru")}
              >
                RU
              </Button>

              {/* TJ */}

              <Button
                danger
                style={{
                  borderRadius: 16,
                  fontWeight: language === "tj" ? 700 : 400,
                }}
                icon={<GlobalOutlined />}
                type={language === "tj" ? "primary" : "default"}
                onClick={() => handleLanguageChange("tj")}
              >
                TJ
              </Button>

              <Button
                danger
                icon={<QuestionCircleOutlined />}
                onClick={handleFAQ}
              >
                {t.faq}
              </Button>

              {/* КОЛОКОЛЬЧИК -> страница «Уведомления» */}
              {/* {isAdmin && (
                <Badge
                  count={users.length}
                  overflowCount={99}
                  size="small"
                  offset={[-2, 2]}
                >
                  <Button
                    danger
                    shape="circle"
                    title={t.notifications}
                    onClick={() => navigate("/notifications")}
                    icon={
                      <BellOutlined
                        style={{
                          fontSize: 16,
                        }}
                      />
                    }
                    style={{
                      width: 35,
                      height: 35,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  />
                </Badge>
              )} */}
            </div>
          </div>

          <Content
            style={{
              margin: "0 15px 15px",
              borderRadius: 25,
              padding: 25,
              background: "#fff",
              overflow: "auto",
              minHeight: "calc(100vh - 120px)",
            }}
          >
            <Outlet />
          </Content>
        </Layout>
      </Layout>

      <Modal
        open={faqOpen}
        onCancel={() => setFaqOpen(false)}
        footer={[
          <Button
            key="close"
            type="primary"
            danger
            onClick={() => setFaqOpen(false)}
            style={{
              borderRadius: 12,
              paddingLeft: 25,
              paddingRight: 25,
            }}
          >
            {t.close}
          </Button>,
        ]}
        width={750}
        centered
        title={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <QuestionCircleOutlined
              style={{
                color: "#ef4444",
                fontSize: 24,
              }}
            />

            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              {t.faqTitle}
            </span>
          </div>
        }
      >
        <div
          style={{
            paddingTop: 10,
          }}
        >
          <Collapse
            accordion
            bordered={false}
            style={{
              background: "#fafafa",
              borderRadius: 14,
            }}
          >
            {t.faqQuestions.map((item, index) => (
              <Panel
                key={index}
                header={
                  <span
                    style={{
                      fontWeight: 600,
                    }}
                  >
                    {index + 1}. {item.question}
                  </span>
                }
              >
                <Paragraph
                  style={{
                    marginBottom: 0,
                    color: "#555",
                    lineHeight: 1.7,
                  }}
                >
                  {item.answer}
                </Paragraph>
              </Panel>
            ))}
          </Collapse>
        </div>
      </Modal>
    </>
  );
};

export default HRSystemLayout;