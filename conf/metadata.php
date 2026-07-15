<?php

declare(strict_types=1);

$meta['max_file_size'] = ['numeric', '_min' => 1];
$meta['enable_file_import'] = ['onoff'];
$meta['enable_clipboard_import'] = ['onoff'];
$meta['enable_gfm_tables'] = ['onoff'];
$meta['task_list_style'] = ['multichoice', '_choices' => ['unicode', 'plain']];
$meta['raw_html_mode'] = ['multichoice', '_choices' => ['text']];
