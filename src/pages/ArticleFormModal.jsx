import { useEffect, useMemo, useState } from "react";
import { Modal, Input, Upload, Button, message } from "antd";
import { UploadOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { useArticlesStore } from "../store/useArticles";
import { getArticleById, updateMyArticleFiles } from "../services/api.service.articles";

/**
 * Окно «Добавить / Редактировать статью».
 * article = null  -> создание
 * article = {...} -> редактирование
 */
export const ArticleFormModal = ({ open, article, onClose, onSaved }) => {
  const { addArticle, editArticle } = useArticlesStore();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadingFull, setLoadingFull] = useState(false);

  const isEdit = !!article;

  useEffect(() => {
    if (!open) return;
    setTitle(article?.title || "");
    setDescription(article?.description || "");
    setText(article?.text || "");
    setImage(null);
    setVideo(null);

    // Список статей не содержит полный текст, поэтому при редактировании
    // подгружаем статью целиком по id
    if (!article?.id) return;
    let cancelled = false;
    setLoadingFull(true);
    getArticleById(article.id)
      .then((res) => {
        if (cancelled) return;
        const full = res?.title !== undefined ? res : res?.data || res;
        setTitle(full?.title ?? article.title ?? "");
        setDescription(full?.description ?? article.description ?? "");
        setText(full?.text ?? full?.content ?? full?.body ?? "");
      })
      .catch((err) => {
        console.error(err);
        message.error("Не удалось загрузить текст статьи");
      })
      .finally(() => !cancelled && setLoadingFull(false));

    return () => {
      cancelled = true;
    };
  }, [open, article]);

  const imagePreview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  const videoPreview = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
  useEffect(() => () => imagePreview && URL.revokeObjectURL(imagePreview), [imagePreview]);
  useEffect(() => () => videoPreview && URL.revokeObjectURL(videoPreview), [videoPreview]);

  const beforeImage = (file) => {
    if (!file.type.startsWith("image/")) {
      message.error("Можно загружать только изображения");
      return Upload.LIST_IGNORE;
    }
    if (file.size / 1024 / 1024 > 5) {
      message.error("Размер изображения не должен превышать 5 MB");
      return Upload.LIST_IGNORE;
    }
    setImage(file);
    return false;
  };

  const beforeVideo = (file) => {
    if (!file.type.startsWith("video/")) {
      message.error("Можно загружать только видео");
      return Upload.LIST_IGNORE;
    }
    if (file.size / 1024 / 1024 > 100) {
      message.error("Размер видео не должен превышать 100 MB");
      return Upload.LIST_IGNORE;
    }
    setVideo(file);
    return false;
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim() || !text.trim()) {
      message.error("Заполните все обязательные поля");
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await editArticle(article.id, {
          title: title.trim(),
          description: description.trim(),
          text: text.trim(),
          status: "published",
        });

        // Новые файлы (если выбраны) отправляем отдельным запросом
        if (image || video) {
          try {
            const fd = new FormData();
            if (image) fd.append("cover", image);
            if (video) fd.append("video", video);
            await updateMyArticleFiles(article.id, fd);
          } catch (fileErr) {
            console.error(fileErr);
            message.warning(
              "Текст сохранён, но файлы заменить не удалось (это можно делать только в своих статьях)"
            );
            onSaved?.();
            onClose();
            return;
          }
        }
        message.success("Статья обновлена");
      } else {
        const fd = new FormData();
        fd.append("title", title.trim());
        fd.append("description", description.trim());
        fd.append("text", text.trim());
        fd.append("status", "published");
        if (image) fd.append("cover", image);
        if (video) fd.append("video", video);
        await addArticle(fd);
        message.success("Статья создана");
      }
      onSaved?.();
      onClose();
    } catch (err) {
      console.error(err);
      message.error(
        err?.response?.data?.error || err?.response?.data?.message || "Не удалось сохранить статью"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <span className="text-lg font-bold">
          {isEdit ? "Редактировать статью" : "Добавить статью"}
        </span>
      }
      open={open}
      onCancel={onClose}
      centered
      width={700}
      destroyOnClose
      footer={[
        <Button key="ok" type="primary" danger loading={saving} disabled={loadingFull} onClick={handleSave}>
          {isEdit ? "Сохранить" : "Создать"}
        </Button>,
        <Button key="cancel" danger onClick={onClose}>
          Отмена
        </Button>,
      ]}
    >
      <div className="flex flex-col gap-5 py-2">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Название <span className="text-red-500">*</span>
          </label>
          <Input size="large" placeholder="Введите название" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Описание <span className="text-red-500">*</span>
          </label>
          <Input.TextArea rows={3} placeholder="Краткое описание" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Текст статьи <span className="text-red-500">*</span>
          </label>
          <Input.TextArea
            rows={8}
            placeholder={loadingFull ? "Загрузка текста..." : "Полный текст статьи"}
            value={text}
            disabled={loadingFull}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">Обложка</label>
            <Upload beforeUpload={beforeImage} maxCount={1} accept="image/*" showUploadList={false}>
              <Button icon={<UploadOutlined />}>Выбрать изображение</Button>
            </Upload>
            {imagePreview && (
              <img src={imagePreview} alt="Превью" className="mt-3 h-40 w-full rounded-2xl object-cover" />
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Видео</label>
            <Upload beforeUpload={beforeVideo} maxCount={1} accept="video/*" showUploadList={false}>
              <Button icon={<VideoCameraOutlined />}>Выбрать видео</Button>
            </Upload>
            {videoPreview && (
              <video src={videoPreview} controls className="mt-3 h-40 w-full rounded-2xl bg-black" />
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ArticleFormModal;