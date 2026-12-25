import {
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FileZipOutlined,
} from '@ant-design/icons';
import { Flex, Typography, theme } from 'antd';
import { fileType, formatFileSize, useLocale, type TaskAttachment } from '@bncui/core';

function FileIcon({ type }: { type: string }) {
  const { token } = theme.useToken();
  const style = { fontSize: 26, color: token.colorTextSecondary };
  if (type === 'PDF') return <FilePdfOutlined style={{ ...style, color: token.colorError }} />;
  if (/^(PNG|JPE?G|GIF|WEBP|SVG|AVIF)$/.test(type)) return <FileImageOutlined style={style} />;
  if (/^(ZIP|RAR|7Z|GZ)$/.test(type)) return <FileZipOutlined style={style} />;
  if (/^(DOCX?|TXT|MD|ODT)$/.test(type)) return <FileTextOutlined style={style} />;
  return <FileOutlined style={style} />;
}

/** Seuls les liens web et les fichiers intégrés s'ouvrent : jamais `javascript:`. */
export const safeFileUrl = (url: string | undefined) =>
  url && /^(https?:|blob:|data:|\.{0,2}\/|[^:]*$)/i.test(url) ? url : undefined;

export function Attachment({ file }: { file: TaskAttachment }) {
  const { token } = theme.useToken();
  const { locale } = useLocale();
  const type = fileType(file.name);
  const details = [type, file.size !== undefined ? formatFileSize(file.size, locale) : '']
    .filter(Boolean)
    .join(' • ');
  const content = (
    <Flex
      align="center"
      gap={10}
      style={{
        width: 180,
        height: '100%',
        padding: 10,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadius,
      }}
    >
      <FileIcon type={type} />
      <div style={{ minWidth: 0 }}>
        <Typography.Text ellipsis title={file.name} style={{ display: 'block', fontSize: 13 }}>
          {type ? file.name.slice(0, -(type.length + 1)) : file.name}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {details}
        </Typography.Text>
      </div>
    </Flex>
  );
  const url = safeFileUrl(file.url);
  return url ? (
    <a href={url} download={file.name} target="_blank" rel="noreferrer">
      {content}
    </a>
  ) : (
    content
  );
}
