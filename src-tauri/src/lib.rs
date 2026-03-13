mod commands;
mod ddev;
mod error;
mod models;
mod state;
mod tray;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            // Projects
            commands::projects::list_projects,
            commands::projects::describe_project,
            // Lifecycle
            commands::lifecycle::start_project,
            commands::lifecycle::stop_project,
            commands::lifecycle::restart_project,
            commands::lifecycle::poweroff,
            commands::lifecycle::delete_project,
            // Logs
            commands::logs::stream_logs,
            commands::logs::stop_log_stream,
            // Snapshots
            commands::snapshots::list_snapshots,
            commands::snapshots::create_snapshot,
            commands::snapshots::restore_snapshot,
            commands::snapshots::delete_snapshot,
            // Database
            commands::database::open_database_client,
            commands::database::export_db,
            commands::database::import_db,
            // System
            commands::system::get_ddev_version,
            commands::system::launch_project,
            commands::system::open_mailpit,
            commands::system::open_ssh,
            commands::system::start_share,
            commands::system::stop_share,
            commands::system::get_share_status,
            commands::system::get_project_resource_stats,
            commands::system::set_xdebug_enabled,
            // Providers
            commands::providers::list_providers,
            commands::providers::pull_provider,
            commands::providers::push_provider,
            commands::providers::stop_provider_sync,
            // Health
            commands::health::get_docker_health,
            commands::health::get_router_health,
            commands::health::get_disk_usage,
            commands::health::check_port_conflicts,
            // Tools
            commands::tools::run_project_tool,
            commands::tools::exec_command,
            commands::tools::list_custom_commands,
            commands::tools::run_custom_command,
            // Addons
            commands::addons::list_available_addons,
            commands::addons::list_installed_addons,
            commands::addons::install_addon,
            commands::addons::remove_addon,
            // Config / Wizard (Phase 3)
            commands::config::pick_directory,
            commands::config::create_project,
            commands::config::read_project_config,
            commands::config::write_project_config,
        ])
        .setup(|app| {
            tray::setup_tray(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
