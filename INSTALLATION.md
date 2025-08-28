# Feishu Inbox Extension Installation Guide

## Prerequisites

1. **Feishu Application Setup**
   - App ID: `cli_a8250092182a500e`
   - App Secret: `NVJH0EfY8okFCHs6SKfdrecXU4J7IIP7`
   - Multidimensional Table URL: https://xiangyangqiaomu.feishu.cn/base/SvZEb1irRawBEsseAUGcFvv4nbe?table=tblJlIKUL573YWjk&view=vewSl681bS

2. **Required Table Fields**
   - Title (Text)
   - Description (Text)
   - URL (Text)
   - Content (Text)
   - Screenshot (Attachment)

## Installation Steps

### 1. Install the Extension

1. Open Chrome browser
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" toggle in the top-right corner
4. Click "Load unpacked" button
5. Select the `feishu-inbox-extension` folder
6. The extension should now appear in your extensions list

### 2. Configure Permissions

The extension will request the following permissions:
- **Active Tab**: To read content from the current webpage
- **Scripting**: To inject content scripts for data extraction
- **Storage**: To store user preferences and temporary data
- **Tabs**: To capture screenshots and manage tab interactions
- **Context Menus**: To add right-click menu options

### 3. Test the Extension

1. Open the test page: `test.html` (included in the extension folder)
2. Click the Feishu Inbox extension icon in your browser toolbar
3. Verify that the popup displays:
   - Title: "Test Page - Feishu Inbox Extension"
   - Description: Content from meta description
   - URL: Current page URL
   - Content Preview: Extracted and converted Markdown

### 4. First Use

1. Navigate to any webpage you want to save
2. Click the extension icon
3. Review the extracted content
4. Toggle "Include Screenshot" if desired
5. Click "Save to Feishu"
6. Check your Feishu table for the new record

## Troubleshooting

### Common Issues

1. **"Failed to extract page data"**
   - Refresh the page and try again
   - Some websites may block content extraction
   - Check browser console for errors

2. **"Failed to save to Feishu"**
   - Verify your internet connection
   - Check that the Feishu app credentials are correct
   - Ensure the table fields match the expected structure

3. **Extension not loading**
   - Make sure you're using Chrome (Chromium-based browsers)
   - Check that "Developer mode" is enabled
   - Try reloading the extension in chrome://extensions/

4. **Permission errors**
   - Grant all requested permissions when installing
   - Check that the extension has access to the current site

### Debug Information

To get debug information:
1. Right-click the extension icon → "Inspect popup"
2. Open browser DevTools → Console tab
3. Look for any error messages or warnings

### API Rate Limits

The Feishu API has rate limits:
- Authentication token: Valid for 2 hours
- File upload: Check Feishu documentation for limits
- Record creation: Batch operations recommended for multiple saves

## Support

If you encounter issues:
1. Check the browser console for errors
2. Verify your Feishu app has the necessary permissions
3. Test with the provided test.html page first
4. Check network connectivity to Feishu APIs

## Security Notes

- App secrets are stored in the extension code (development setup)
- For production, consider using more secure credential management
- The extension only accesses active tabs when explicitly triggered
- No data is stored locally except temporary processing