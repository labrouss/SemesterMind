// src-tauri/src/main.rs
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::Manager;

#[derive(Debug, Serialize, Deserialize)]
struct OllamaRequest {
    model: String,
    prompt: String,
    stream: bool,
}

#[derive(Debug, Serialize, Deserialize)]
struct OllamaEmbedRequest {
    model: String,
    prompt: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct OllamaResponse {
    response: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct Document {
    id: String,
    name: String,
    path: String,
    subject: String,
    semester: String,
    upload_date: String,
}

// Check if Ollama is running
#[tauri::command]
async fn check_ollama_status(base_url: String) -> Result<bool, String> {
    let client = reqwest::Client::new();
    match client.get(format!("{}/api/tags", base_url)).send().await {
        Ok(response) => Ok(response.status().is_success()),
        Err(_) => Ok(false),
    }
}

// Get list of available models from Ollama
#[tauri::command]
async fn get_ollama_models(base_url: String) -> Result<Vec<String>, String> {
    let client = reqwest::Client::new();
    let response = client
        .get(format!("{}/api/tags", base_url))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    
    let json: serde_json::Value = response.json().await.map_err(|e| e.to_string())?;
    
    let models = json["models"]
        .as_array()
        .ok_or("Invalid response format")?
        .iter()
        .filter_map(|m| m["name"].as_str().map(String::from))
        .collect();
    
    Ok(models)
}

// Send prompt to Ollama
#[tauri::command]
async fn query_ollama(
    base_url: String,
    model: String,
    prompt: String,
) -> Result<String, String> {
    let client = reqwest::Client::new();
    let request_body = OllamaRequest {
        model,
        prompt,
        stream: false,
    };
    
    let response = client
        .post(format!("{}/api/generate", base_url))
        .json(&request_body)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    
    let json: OllamaResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(json.response)
}

// Generate embeddings using Ollama
#[tauri::command]
async fn generate_embeddings(
    base_url: String,
    model: String,
    text: String,
) -> Result<Vec<f64>, String> {
    let client = reqwest::Client::new();
    let request_body = OllamaEmbedRequest {
        model,
        prompt: text,
    };
    
    let response = client
        .post(format!("{}/api/embeddings", base_url))
        .json(&request_body)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    
    let json: serde_json::Value = response.json().await.map_err(|e| e.to_string())?;
    
    let embeddings = json["embedding"]
        .as_array()
        .ok_or("Invalid embedding response")?
        .iter()
        .filter_map(|v| v.as_f64())
        .collect();
    
    Ok(embeddings)
}

// Save uploaded document to app data directory
#[tauri::command]
async fn save_document(
    app_handle: tauri::AppHandle,
    file_path: String,
    subject: String,
    semester: String,
) -> Result<Document, String> {
    let app_data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("Could not resolve app data directory")?;
    
    let documents_dir = app_data_dir.join("documents").join(&subject);
    fs::create_dir_all(&documents_dir).map_err(|e| e.to_string())?;
    
    let source_path = PathBuf::from(&file_path);
    let file_name = source_path
        .file_name()
        .ok_or("Invalid file path")?
        .to_str()
        .ok_or("Invalid file name")?;
    
    let dest_path = documents_dir.join(file_name);
    fs::copy(&source_path, &dest_path).map_err(|e| e.to_string())?;
    
    let doc = Document {
        id: uuid::Uuid::new_v4().to_string(),
        name: file_name.to_string(),
        path: dest_path.to_str().unwrap().to_string(),
        subject,
        semester,
        upload_date: chrono::Local::now().to_rfc3339(),
    };
    
    Ok(doc)
}

// Read document content (for PDFs, return base64)
#[tauri::command]
async fn read_document(file_path: String) -> Result<String, String> {
    let content = fs::read(&file_path).map_err(|e| e.to_string())?;
    Ok(base64::encode(content))
}

// Get app data directory path
#[tauri::command]
async fn get_app_data_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    let app_data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("Could not resolve app data directory")?;
    
    Ok(app_data_dir.to_str().unwrap().to_string())
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // Create app data directories on first run
            let app_data_dir = app
                .path_resolver()
                .app_data_dir()
                .expect("Could not resolve app data directory");
            
            fs::create_dir_all(app_data_dir.join("documents"))
                .expect("Could not create documents directory");
            fs::create_dir_all(app_data_dir.join("vector_store"))
                .expect("Could not create vector_store directory");
            fs::create_dir_all(app_data_dir.join("database"))
                .expect("Could not create database directory");
            
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            check_ollama_status,
            get_ollama_models,
            query_ollama,
            generate_embeddings,
            save_document,
            read_document,
            get_app_data_dir,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
