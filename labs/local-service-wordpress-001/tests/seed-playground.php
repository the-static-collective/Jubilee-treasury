<?php
// Included by Playground inside the disposable local instance only.
require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';

function jubilee_smoke_require($condition, $message) {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

jubilee_smoke_require(get_stylesheet() === 'jubilee-local-service', 'Theme not active');
jubilee_smoke_require(wp_is_block_theme(), 'Block theme not detected');
jubilee_smoke_require(!get_option('active_plugins'), 'Unexpected active plugin');

$registry = WP_Block_Patterns_Registry::get_instance();
$ids = [];
$expected = ['auto-repair' => 'Juniper Motor & Tire',
    'appliance-repair' => 'Copper Kettle Appliance Repair',
    'septic-service' => 'Prairie Lantern Septic'];
foreach ($expected as $slug => $name) {
    $pattern = $registry->get_registered('jubilee-local-service/' . $slug);
    jubilee_smoke_require(is_array($pattern), 'Pattern not registered: ' . $slug);
    $ids[$slug] = wp_insert_post([
        'post_title' => $name, 'post_name' => $slug, 'post_type' => 'page',
        'post_status' => 'publish', 'post_content' => $pattern['content'],
    ], true);
    jubilee_smoke_require(is_int($ids[$slug]) && $ids[$slug] > 0, 'Could not create page: ' . $slug);
}
$invite = $registry->get_registered('jubilee-local-service/one-open-invitation');
jubilee_smoke_require(is_array($invite), 'Optional invitation pattern not registered');
$ids['invitation-draft'] = wp_insert_post([
    'post_title' => 'Unlinked fictional invitation fixture', 'post_type' => 'page',
    'post_status' => 'publish', 'post_content' => $invite['content'],
], true);
$edited_invite = str_replace(
    'class="wp-block-button__link wp-element-button"',
    'class="wp-block-button__link wp-element-button" href="' . esc_url($jubilee_invitation_url) . '"',
    $invite['content'], $link_edits
);
jubilee_smoke_require($link_edits === 1, 'Expected exactly one editable invite button');
$ids['invitation-linked'] = wp_insert_post([
    'post_title' => 'Linked fictional invitation fixture', 'post_type' => 'page',
    'post_status' => 'publish', 'post_content' => $edited_invite,
], true);
foreach (['invitation-draft', 'invitation-linked'] as $case) {
    jubilee_smoke_require(is_int($ids[$case]) && $ids[$case] > 0, 'Could not save ' . $case);
}
update_option('blogname', 'Jubilee local smoke test');
update_option('show_on_front', 'page');
update_option('page_on_front', $ids['auto-repair']);
$edited = wp_update_post(['ID' => $ids['appliance-repair'], 'post_content' =>
    str_replace('8 a.m.–5 p.m.', '9 a.m.–4 p.m.', get_post_field('post_content', $ids['appliance-repair']))], true);
jubilee_smoke_require(is_int($edited) && $edited > 0, 'Owner content edit failed');
file_put_contents(ABSPATH . 'jubilee-smoke-result.json', wp_json_encode([
    'version' => get_bloginfo('version'), 'ids' => $ids,
]));
