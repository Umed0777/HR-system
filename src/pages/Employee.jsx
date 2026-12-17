import { useEffect, useState, useMemo } from "react";
import { useEmployeeStore } from "../store/useEmployee";
import { useDepartmentStore } from "../store/useDepartment";
import { usePositionStore } from "../store/usePosition";
import { useSubDepartmentStore } from "../store/useSubdepartment";
import { useAccountStore } from "../store/useAccount";
import {
    Table, Button, Modal, Input, Space, message, Select,
    Typography, Descriptions, Tag, Pagination, Tooltip,
} from "antd";
import {
    EditOutlined, DeleteOutlined, UserOutlined, MailOutlined,
    PhoneOutlined, UserAddOutlined, LockOutlined, SearchOutlined,
} from "@ant-design/icons";

const { Title } = Typography;

const emptyAccountForm = {
    firstName: "",
    lastName: "",
    email: "",
    userName: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
};

const emptyEmployeeForm = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    departmentId: null,
    subDepartmentId: null,
    positionId: null,
};

// Для поиска: без учёта регистра и таджикских букв (ҳ = х, қ = к и т.д.)
const letterMap = { ғ: "г", ӣ: "и", қ: "к", ӯ: "у", ҳ: "х", ҷ: "ч", ё: "е" };
const normalize = (value) =>
    (value || "").toLowerCase().replace(/[ғӣқӯҳҷё]/g, (c) => letterMap[c]);

export const Employee = () => {
    const {
        employees = [],
        fetchEmployee,
        addEmployee,
        editEmployee,
        removeEmployee,
        loading,
    } = useEmployeeStore();

    const { departments = [], fetchDepartments } = useDepartmentStore();
    const { subdepartments = [], fetchSubDepartments } = useSubDepartmentStore();
    const { positions = [], fetchPositions } = usePositionStore();
    const { users = [], fetchUsers, registerUser } = useAccountStore();

    const [editOpen, setEditOpen] = useState(false);
    const [viewOpen, setViewOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [accountLoading, setAccountLoading] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewingEmployee, setViewingEmployee] = useState(null);

    const [search, setSearch] = useState("");
    const [localPage, setLocalPage] = useState(1);
    const [localPageSize, setLocalPageSize] = useState(10);

    const [form, setForm] = useState(emptyEmployeeForm);
    const [accountForm, setAccountForm] = useState(emptyAccountForm);

    useEffect(() => {
        fetchEmployee(1, 1000);
        fetchDepartments(1, 1000);
        fetchSubDepartments(1, 1000);
        fetchPositions(1, 1000);
        fetchUsers(1, 1000);
    }, []);

    // Поиск по фамилии и имени, порядок слов любой
    const filteredEmployees = useMemo(() => {
        const list = Array.isArray(employees) ? employees : [];
        const words = normalize(search).split(/\s+/).filter(Boolean);
        if (!words.length) return list;

        return list.filter((e) => {
            const fullName = normalize(`${e.lastName || ""} ${e.firstName || ""}`);
            return words.every((word) => fullName.includes(word));
        });
    }, [employees, search]);

    const paginatedEmployees = useMemo(() => {
        const start = (localPage - 1) * localPageSize;
        return filteredEmployees.slice(start, start + localPageSize);
    }, [filteredEmployees, localPage, localPageSize]);

    // Если после удаления страница опустела, переходим на последнюю
    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(filteredEmployees.length / localPageSize));
        if (localPage > lastPage) setLocalPage(lastPage);
    }, [filteredEmployees.length, localPage, localPageSize]);

    // Email-ы, у которых уже есть аккаунт
    const registeredEmails = useMemo(() => {
        const list = Array.isArray(users) ? users : [];
        return new Set(
            list
                .map((u) => (u?.email || "").trim().toLowerCase())
                .filter(Boolean)
        );
    }, [users]);

    const hasAccount = (record) =>
        registeredEmails.has((record?.email || "").trim().toLowerCase());

    const handlePageChange = (page, pageSize) => {
        if (pageSize !== localPageSize) {
            setLocalPageSize(pageSize);
            setLocalPage(1);
        } else {
            setLocalPage(page);
        }
    };

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setLocalPage(1);
    };

    const handleEdit = (e, record = null) => {
        e.stopPropagation();
        setEditing(record);
        setForm({
            firstName: record?.firstName || "",
            lastName: record?.lastName || "",
            email: record?.email || "",
            phone: record?.phone || "",
            address: record?.address || "",
            departmentId: record?.departmentId ?? null,
            subDepartmentId: record?.subDepartmentId ?? null,
            positionId: record?.positionId ?? null,
        });
        setEditOpen(true);
    };

    const handleView = (record) => {
        setViewingEmployee(record);
        setViewOpen(true);
    };

    const handleAdd = () => {
        setEditing(null);
        setForm(emptyEmployeeForm);
        setEditOpen(true);
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        try {
            await removeEmployee(id);
            message.success("Сотрудник удален");
        } catch (err) {
            message.error("Ошибка при удалении");
        }
    };

    const handleSave = async () => {
        try {
            if (editing) {
                await editEmployee(editing.id, form);
                message.success("Обновлено");
            } else {
                await addEmployee(form);
                message.success("Добавлено");
            }
            setEditOpen(false);
        } catch (err) {
            message.error("Ошибка");
            console.log(err);
        }
    };

    const handleCancel = () => {
        setEditOpen(false);
        setEditing(null);
    };

    // Открыть окно создания аккаунта
    const handleOpenAccount = (e, record) => {
        e.stopPropagation();
        setAccountForm({
            ...emptyAccountForm,
            firstName: record?.firstName || "",
            lastName: record?.lastName || "",
            email: record?.email || "",
            phoneNumber: record?.phone || "",
            userName: (record?.email || "").split("@")[0],
        });
        setAccountOpen(true);
    };

    // Отправить регистрацию
    const handleRegister = async () => {
        const { userName, email, password, confirmPassword } = accountForm;

        if (!userName || !email || !password) {
            message.warning("Заполните все обязательные поля");
            return;
        }
        if (password !== confirmPassword) {
            message.error("Пароли не совпадают");
            return;
        }

        setAccountLoading(true);
        try {
            // Пробуем пустую строку вместо null (сервер может отклонять null)
            await registerUser({ ...accountForm, roleId: "" });
            message.success("Аккаунт создан");
            setAccountOpen(false);
            setAccountForm(emptyAccountForm);
        } catch (err) {
            const data = err?.response?.data;
            console.log("REGISTER ERROR:", JSON.stringify(data, null, 2));

            // Показываем конкретные поля, которые не прошли валидацию
            const fieldErrors = data?.errors
                ? Object.entries(data.errors)
                    .map(([field, msgs]) =>
                        `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`
                    )
                    .join(" | ")
                : null;

            message.error(
                fieldErrors ||
                data?.message ||
                data?.title ||
                "Ошибка при создании аккаунта"
            );
        } finally {
            setAccountLoading(false);
        }
    };

    const departmentsArray = Array.isArray(departments) ? departments : (departments?.data || []);
    const subdepartmentsArray = Array.isArray(subdepartments) ? subdepartments : (subdepartments?.data || []);
    const positionsArray = Array.isArray(positions) ? positions : (positions?.data || []);

    const getDepartmentName = (id) => {
        const dep = departmentsArray.find((d) => Number(d.id) === Number(id));
        return dep?.name || "-";
    };

    const getSubDepartmentName = (id) => {
        const sub = subdepartmentsArray.find((s) => Number(s.id) === Number(id));
        return sub?.name || "-";
    };

    const getPositionName = (id) => {
        const pos = positionsArray.find((p) => Number(p.id) === Number(id));
        return pos?.title || "-";
    };

    const columns = [
        {
            title: "№",
            key: "number",
            width: 60,
            render: (_, __, index) => (localPage - 1) * localPageSize + index + 1,
        },
        { title: "Фамилия", dataIndex: "lastName", key: "lastName" },
        { title: "Имя", dataIndex: "firstName", key: "firstName" },
        { title: "Email", dataIndex: "email", key: "email" },
        { title: "Телефон", dataIndex: "phone", key: "phone" },
        {
            title: "Управление",
            key: "department",
            render: (_, record) => getDepartmentName(record?.departmentId),
        },
        {
            title: "Отделение",
            key: "subdepartment",
            render: (_, record) => getSubDepartmentName(record?.subDepartmentId),
        },
        {
            title: "Должность",
            key: "position",
            render: (_, record) => getPositionName(record?.positionId),
        },
        {
            title: "Действие",
            key: "action",
            width: 330,
            render: (_, record) => (
                <Space>
                    {/* Слот фиксированной ширины: иконка или пустое место */}
                    <div style={{ width: 32, height: 32 }}>
                        {!hasAccount(record) && (
                            <Tooltip title="Создать аккаунт">
                                <Button
                                    icon={<UserAddOutlined />}
                                    onClick={(e) => handleOpenAccount(e, record)}
                                    size="middle"
                                />
                            </Tooltip>
                        )}
                    </div>
                    <Button
                        icon={<EditOutlined />}
                        onClick={(e) => handleEdit(e, record)}
                        size="middle"
                        type="primary"
                        danger
                    >
                        Редактировать
                    </Button>
                    <Button
                        danger
                        icon={<DeleteOutlined />}
                        onClick={(e) => handleDelete(e, record.id)}
                        size="middle"
                    >
                        Удалить
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 20 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                    marginBottom: 20,
                }}
            >
                <Title level={3} style={{ margin: 0 }}>Сотрудники</Title>
                <Space wrap>
                    <Input
                        placeholder="Поиск по фамилии и имени"
                        prefix={<SearchOutlined style={{ color: "#ff4d4f" }} />}
                        value={search}
                        onChange={handleSearch}
                        allowClear
                        style={{ width: 280, borderColor: "#ff4d4f" }}
                    />
                    <Button type="primary" danger onClick={handleAdd}>
                        Добавить сотрудника
                    </Button>
                </Space>
            </div>

            <Table
                dataSource={paginatedEmployees}
                columns={columns}
                rowKey={(record) => record?.id}
                onRow={(record) => ({
                    onClick: () => handleView(record),
                    style: { cursor: "pointer" },
                })}
                loading={loading}
                pagination={false}
                scroll={{ x: 1300 }}
            />

            <div style={{ marginTop: 16, textAlign: "right", display: "flex", justifyContent: "end" }}>
                <Pagination
                    current={localPage}
                    pageSize={localPageSize}
                    total={filteredEmployees.length}
                    onChange={handlePageChange}
                    showSizeChanger={false}
                    showTotal={(total) => `Всего ${total} записей`}
                />
            </div>

            {/* Просмотр */}
            <Modal
                title="Информация о сотруднике"
                open={viewOpen}
                onCancel={() => setViewOpen(false)}
                footer={[
                    <Button key="close" onClick={() => setViewOpen(false)}>
                        Закрыть
                    </Button>,
                ]}
                width={600}
            >
                {viewingEmployee && (
                    <Descriptions bordered column={1} size="middle">
                        <Descriptions.Item label="Фамилия">
                            {viewingEmployee.lastName || "-"}
                        </Descriptions.Item>
                        <Descriptions.Item label="Имя">
                            {viewingEmployee.firstName || "-"}
                        </Descriptions.Item>
                        <Descriptions.Item label="Email">
                            <a href={`mailto:${viewingEmployee.email}`}>{viewingEmployee.email || "-"}</a>
                        </Descriptions.Item>
                        <Descriptions.Item label="Телефон">
                            <a href={`tel:${viewingEmployee.phone}`}>{viewingEmployee.phone || "-"}</a>
                        </Descriptions.Item>
                        <Descriptions.Item label="Управление">
                            <Tag color="green">{getDepartmentName(viewingEmployee.departmentId)}</Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Отделение">
                            <Tag color="cyan">{getSubDepartmentName(viewingEmployee.subDepartmentId)}</Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Должность">
                            <Tag color="orange">{getPositionName(viewingEmployee.positionId)}</Tag>
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>

            {/* Добавление / редактирование */}
            <Modal
                title={editing ? "Редактировать сотрудника" : "Добавить сотрудника"}
                open={editOpen}
                onCancel={handleCancel}
                width={500}
                footer={[
                    <Button key="ok" danger type="primary" onClick={handleSave}>
                        {editing ? "Изменить" : "Сохранить"}
                    </Button>,
                    <Button key="cancel" danger onClick={handleCancel}>
                        Отменить
                    </Button>,
                ]}
            >
                <Space direction="vertical" style={{ width: "100%" }} size="middle">
                    <Input
                        placeholder="Фамилия"
                        value={form.lastName}
                        onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                        prefix={<UserOutlined />}
                    />
                    <Input
                        placeholder="Имя"
                        value={form.firstName}
                        onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        prefix={<UserOutlined />}
                    />
                    <Input
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        prefix={<MailOutlined />}
                    />
                    <Input
                        placeholder="Телефон"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        prefix={<PhoneOutlined />}
                        maxLength={9}
                    />
                    <Select
                        placeholder="Управление"
                        value={form.departmentId}
                        onChange={(value) =>
                            setForm({ ...form, departmentId: value, subDepartmentId: null })
                        }
                        style={{ width: "100%" }}
                        options={departmentsArray.map((d) => ({ label: d.name, value: d.id }))}
                        allowClear
                    />
                    <Select
                        placeholder="Отделение"
                        value={form.subDepartmentId}
                        onChange={(value) => setForm({ ...form, subDepartmentId: value })}
                        style={{ width: "100%" }}
                        options={subdepartmentsArray.map((s) => ({ label: s.name, value: s.id }))}
                        allowClear
                    />
                    <Select
                        placeholder="Должность"
                        value={form.positionId}
                        onChange={(value) => setForm({ ...form, positionId: value })}
                        style={{ width: "100%" }}
                        options={positionsArray.map((p) => ({ label: p.title, value: p.id }))}
                        allowClear
                    />
                </Space>
            </Modal>

            {/* Создание аккаунта (без поля Role ID) */}
            <Modal
                title="Создать аккаунт"
                open={accountOpen}
                onCancel={() => setAccountOpen(false)}
                width={500}
                footer={[
                    <Button
                        key="ok"
                        danger
                        type="primary"
                        loading={accountLoading}
                        onClick={handleRegister}
                    >
                        Создать
                    </Button>,
                    <Button key="cancel" danger onClick={() => setAccountOpen(false)}>
                        Отменить
                    </Button>,
                ]}
            >
                <Space direction="vertical" style={{ width: "100%" }} size="middle">
                    <Input
                        placeholder="Фамилия"
                        value={accountForm.lastName}
                        onChange={(e) => setAccountForm({ ...accountForm, lastName: e.target.value })}
                        prefix={<UserOutlined />}
                    />
                    <Input
                        placeholder="Имя"
                        value={accountForm.firstName}
                        onChange={(e) => setAccountForm({ ...accountForm, firstName: e.target.value })}
                        prefix={<UserOutlined />}
                    />
                    <Input
                        placeholder="Email"
                        value={accountForm.email}
                        onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                        prefix={<MailOutlined />}
                    />
                    <Input
                        placeholder="Логин (userName)"
                        value={accountForm.userName}
                        onChange={(e) => setAccountForm({ ...accountForm, userName: e.target.value })}
                        prefix={<UserOutlined />}
                    />
                    <Input
                        placeholder="Телефон"
                        value={accountForm.phoneNumber}
                        onChange={(e) => setAccountForm({ ...accountForm, phoneNumber: e.target.value })}
                        prefix={<PhoneOutlined />}
                    />
                    <Input.Password
                        placeholder="Пароль"
                        value={accountForm.password}
                        onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                        prefix={<LockOutlined />}
                    />
                    <Input.Password
                        placeholder="Подтвердите пароль"
                        value={accountForm.confirmPassword}
                        onChange={(e) => setAccountForm({ ...accountForm, confirmPassword: e.target.value })}
                        prefix={<LockOutlined />}
                    />
                </Space>
            </Modal>
        </div>
    );
};