# Feishu Inbox Chrome Extension

A Chrome extension that automatically captures webpage content (title, description, URL, content as Markdown) and saves it to your Feishu multidimensional table.

## Features

- **Auto Extract**: Automatically extracts webpage title, description, URL, and main content
- **Markdown Conversion**: Converts HTML content to clean Markdown format
- **Screenshot Capture**: Optional screenshot capture functionality
- **Feishu Integration**: Direct integration with Feishu Bitable API
- **Easy to Use**: Simple popup interface for quick saving

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked" and select the extension folder
4. The Feishu Inbox extension should now appear in your extensions

## Configuration

Before using the extension, make sure your Feishu application credentials are correctly set in the `background.js` file:

```javascript
this.appId = 'your_app_id';
this.appSecret = 'your_app_secret';
this.appToken = 'your_app_token';
this.tableId = 'your_table_id';
```

## Usage

1. Navigate to any webpage you want to save
2. Click the Feishu Inbox extension icon in your browser toolbar
3. Review the extracted content in the popup
4. Optionally toggle "Include Screenshot" to capture a screenshot
5. Click "Save to Feishu" to save the content to your table

## API Integration

This extension integrates with the Feishu Open API:
- Authentication: Uses tenant access token
- File Upload: Screenshots are uploaded to Feishu Drive
- Bitable Integration: Records are created in your specified table

## Table Structure

The extension expects a Feishu table with the following fields:
- **Title**: Text field for webpage title
- **Description**: Text field for webpage description  
- **URL**: Text field for webpage URL
- **Content**: Text field for Markdown content
- **Screenshot**: Attachment field for webpage screenshots

## Development

The extension consists of:
- `manifest.json`: Extension configuration
- `popup.html/css/js`: User interface
- `content.js`: Content extraction and HTML to Markdown conversion
- `background.js`: Feishu API integration and file handling

## Troubleshooting

1. **Authentication Issues**: Verify your App ID and App Secret are correct
2. **Permission Errors**: Make sure the extension has necessary permissions
3. **Upload Failures**: Check your network connection and Feishu API status
4. **Content Extraction Issues**: Some websites may block content extraction

## License

MIT License