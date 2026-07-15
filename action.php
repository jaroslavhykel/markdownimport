<?php

declare(strict_types=1);

use dokuwiki\Extension\ActionPlugin;
use dokuwiki\Extension\Event;
use dokuwiki\Extension\EventHandler;

class action_plugin_markdownimport extends ActionPlugin
{
    public function register(EventHandler $controller): void
    {
        $controller->register_hook('TOOLBAR_DEFINE', 'AFTER', $this, 'handleToolbar');
    }

    public function handleToolbar(Event $event, mixed $param): void
    {
        if (!is_array($event->data)) {
            return;
        }

        $config = $this->getClientConfig();
        $labels = $this->getClientLabels();

        if ($config['enableFileImport']) {
            $event->data[] = $this->createButton(
                'file',
                $this->getLang('button_import'),
                'images/import-md.svg',
                $config,
                $labels
            );
        }

        if ($config['enableClipboardImport']) {
            $event->data[] = $this->createButton(
                'clipboard',
                $this->getLang('button_paste'),
                'images/paste-md.svg',
                $config,
                $labels
            );
        }
    }

    /** @return array<string, mixed> */
    private function createButton(
        string $action,
        string $title,
        string $icon,
        array $config,
        array $labels
    ): array {
        return [
            'type' => 'markdownimport',
            'title' => $title,
            'icon' => '../../plugins/markdownimport/' . $icon,
            'key' => '',
            'action' => $action,
            'markdownimportConfig' => $config,
            'markdownimportLabels' => $labels,
        ];
    }

    /** @return array<string, bool|int|string> */
    private function getClientConfig(): array
    {
        $maxFileSize = filter_var($this->getConf('max_file_size'), FILTER_VALIDATE_INT);
        if ($maxFileSize === false || $maxFileSize < 1) {
            $maxFileSize = 2097152;
        }

        $taskListStyle = (string) $this->getConf('task_list_style');
        if (!in_array($taskListStyle, ['unicode', 'plain'], true)) {
            $taskListStyle = 'unicode';
        }

        return [
            'maxFileSize' => $maxFileSize,
            'enableFileImport' => $this->toBoolean($this->getConf('enable_file_import'), true),
            'enableClipboardImport' => $this->toBoolean($this->getConf('enable_clipboard_import'), true),
            'enableGfmTables' => $this->toBoolean($this->getConf('enable_gfm_tables'), true),
            'taskListStyle' => $taskListStyle,
            'rawHtmlMode' => 'text',
        ];
    }

    /** @return array<string, string> */
    private function getClientLabels(): array
    {
        $keys = [
            'error_file_read',
            'error_file_size',
            'error_file_type',
            'error_clipboard',
            'clipboard_empty',
            'fallback_title',
            'fallback_description',
            'fallback_confirm',
            'fallback_cancel',
            'error_conversion',
            'error_editor_missing',
        ];

        $labels = [];
        foreach ($keys as $key) {
            $labels[$key] = $this->getLang($key);
        }
        return $labels;
    }

    private function toBoolean(mixed $value, bool $default): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        if (is_int($value) || is_string($value)) {
            $validated = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            return $validated ?? $default;
        }
        return $default;
    }
}
