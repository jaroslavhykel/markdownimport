<?php

declare(strict_types=1);

namespace dokuwiki\Extension {
    class ActionPlugin
    {
        /** @var array<string, mixed> */
        public array $testConf = [];
        /** @var array<string, string> */
        public array $testLang = [];

        public function getConf(string $key): mixed
        {
            return $this->testConf[$key] ?? null;
        }

        public function getLang(string $key): string
        {
            return $this->testLang[$key] ?? $key;
        }
    }

    class Event
    {
        public mixed $data;

        public function __construct(mixed $data)
        {
            $this->data = $data;
        }
    }

    class EventHandler
    {
        /** @var array<int, array<int, mixed>> */
        public array $hooks = [];

        public function register_hook(mixed ...$arguments): void
        {
            $this->hooks[] = $arguments;
        }
    }
}

namespace {
    require dirname(__DIR__, 2) . '/action.php';

    use dokuwiki\Extension\Event;
    use dokuwiki\Extension\EventHandler;

    function check(bool $condition, string $message): void
    {
        if (!$condition) {
            throw new RuntimeException($message);
        }
    }

    function plugin(array $conf = []): action_plugin_markdownimport
    {
        $plugin = new action_plugin_markdownimport();
        $plugin->testConf = $conf + [
            'max_file_size' => 2097152,
            'enable_file_import' => 1,
            'enable_clipboard_import' => 1,
            'enable_gfm_tables' => 1,
            'task_list_style' => 'unicode',
            'raw_html_mode' => 'text',
        ];
        $plugin->testLang = [
            'button_import' => 'Import MD',
            'button_paste' => 'Paste MD',
        ];
        return $plugin;
    }

    /** @return array<string, string> */
    function loadLanguageFile(string $path): array
    {
        $lang = [];
        require $path;
        return $lang;
    }

    $plugin = plugin();
    $handler = new EventHandler();
    $plugin->register($handler);
    check(count($handler->hooks) === 1, 'Expected one event hook');
    check($handler->hooks[0][0] === 'TOOLBAR_DEFINE', 'Expected TOOLBAR_DEFINE hook');

    $event = new Event([]);
    $plugin->handleToolbar($event, null);
    check(count($event->data) === 2, 'Expected both toolbar buttons');
    check($event->data[0]['action'] === 'file', 'Expected file button');
    check($event->data[1]['action'] === 'clipboard', 'Expected clipboard button');
    check($event->data[0]['title'] === 'Import MD', 'Expected localized import label');

    $event = new Event([]);
    plugin(['enable_file_import' => 0])->handleToolbar($event, null);
    check(count($event->data) === 1 && $event->data[0]['action'] === 'clipboard', 'File button should be hidden');

    $event = new Event([]);
    plugin(['enable_clipboard_import' => 0])->handleToolbar($event, null);
    check(count($event->data) === 1 && $event->data[0]['action'] === 'file', 'Clipboard button should be hidden');

    $event = new Event([]);
    plugin(['max_file_size' => 'invalid', 'task_list_style' => 'invalid'])->handleToolbar($event, null);
    check($event->data[0]['markdownimportConfig']['maxFileSize'] === 2097152, 'Invalid size should use safe default');
    check($event->data[0]['markdownimportConfig']['taskListStyle'] === 'unicode', 'Invalid task style should use safe default');

    $event = new Event('invalid');
    plugin()->handleToolbar($event, null);
    check($event->data === 'invalid', 'Invalid toolbar data should be ignored');

    $pluginRoot = dirname(__DIR__, 2);
    $english = loadLanguageFile($pluginRoot . '/lang/en/lang.php');
    $german = loadLanguageFile($pluginRoot . '/lang/de/lang.php');
    $englishSettings = loadLanguageFile($pluginRoot . '/lang/en/settings.php');
    $germanSettings = loadLanguageFile($pluginRoot . '/lang/de/settings.php');
    check(array_keys($german) === array_keys($english), 'German UI translation keys should match English');
    check(array_keys($germanSettings) === array_keys($englishSettings), 'German setting keys should match English');
    check($german['button_import'] === 'MD importieren', 'Expected German import label');
    check($german['button_paste'] === 'MD einfügen', 'Expected German clipboard label');

    echo "PHP action tests passed\n";
}
