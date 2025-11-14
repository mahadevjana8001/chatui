# API Contracts & Integration Plan

## Overview
WhatsApp-style chat application showing contacts and their message conversations.

## Current Mock Data Status
- **Frontend**: Using mock data from `/app/frontend/src/mock.js`
- **Mock contacts**: 4 sample contacts with profile info
- **Mock messages**: Sample conversation data for contact 918001608004

---

## API Endpoints Required

### 1. Get Chat Contacts (Paginated)
**Endpoint:** `GET /api/chat-contacts`
**Query Parameters:** 
- `page` (number): Page number for pagination

**External API:**
```
GET https://api.campaigningtool.com/web/chat-contact?page=1
Authorization: Bearer {token}
```

**Response Structure:**
```json
{
  "status": true,
  "message": "Data Fetch Successful",
  "data": {
    "data": [
      {
        "wa_id": "918001608004",
        "name": "Mahadev Jana",
        "is_saved_contact": false,
        "contact_id": null,
        "contact_name": null,
        "profile_picture": null,
        "date": "2025-09-12T17:49:39.000000Z",
        "can_reply": true,
        "last_update_time": "2025-11-13T21:28:00.000000Z"
      }
    ],
    "next_page_url": "https://api.campaigningtool.com/web/chat-contact?page=2" | null
  }
}
```

### 2. Get Contact Messages (Paginated)
**Endpoint:** `GET /api/contact-chat/:encoded_wa_id`
**Path Parameters:**
- `encoded_wa_id` (string): Base64 encoded WhatsApp ID (e.g., "OTE4MDAxNjA4MDA0")

**Query Parameters:**
- `page` (number): Page number for pagination

**External API:**
```
GET https://api.campaigningtool.com/web/contact-chat/{encoded_wa_id}?page=1
Authorization: Bearer {token}
```

**Response Structure:**
```json
{
  "status": true,
  "message": "Data Fetch Successful",
  "data": {
    "data": [
      {
        "id": 411,
        "message_id": "wamid.HBgM...",
        "body": "Hello Mahadev Jana! How can I assist you today?",
        "agent_id": "001",
        "body_type": "text",
        "type": "outgoing",
        "file_id": null,
        "file_type": null,
        "caption": null,
        "message_deliver": "3",
        "date": "2025-11-08",
        "time": "00:51:55"
      }
    ],
    "next_page_url": "https://api.campaigningtool.com/web/contact-chat/{encoded_wa_id}?page=2" | null
  }
}
```

---

## Backend Implementation Plan

### 1. Environment Variables
Add to `/app/backend/.env`:
```
CAMPAIGNING_API_URL=https://api.campaigningtool.com
CAMPAIGNING_AUTH_TOKEN=Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
```

### 2. Backend API Endpoints to Create

#### `/api/chat-contacts`
- **Method:** GET
- **Query:** `page` (default: 1)
- **Logic:**
  - Forward request to external API with Bearer token
  - Return contacts list with pagination info
  - Handle errors gracefully

#### `/api/contact-chat/<encoded_wa_id>`
- **Method:** GET
- **Path:** `encoded_wa_id` (base64 encoded WhatsApp ID)
- **Query:** `page` (default: 1)
- **Logic:**
  - Forward request to external API with Bearer token
  - Return messages in reverse chronological order
  - Handle pagination with next_page_url

### 3. Utilities Needed
- **Base64 encoding/decoding** for WhatsApp IDs
- **HTTP client** (requests library) for external API calls
- **Error handling** for API failures
- **Token management** from environment

---

## Frontend Integration Changes

### Files to Update:
1. `/app/frontend/src/pages/ChatApp.jsx`

### Changes Required:

#### A. Replace Mock Data with API Calls

**Current Mock Implementation:**
```javascript
// In useEffect
setContacts(mockContacts);
```

**New API Implementation:**
```javascript
// Fetch contacts from backend
const fetchContacts = async (page = 1) => {
  setLoading(true);
  try {
    const response = await axios.get(`${API}/chat-contacts?page=${page}`);
    setContacts(response.data.data.data);
    setNextContactsPage(response.data.data.next_page_url);
  } catch (error) {
    console.error('Error fetching contacts:', error);
  } finally {
    setLoading(false);
  }
};
```

#### B. Load Messages for Selected Contact

**Current Mock Implementation:**
```javascript
const contactMessages = mockMessages[selectedContact.wa_id] || [];
setMessages(contactMessages.reverse());
```

**New API Implementation:**
```javascript
// Encode WhatsApp ID to base64
const encodeWaId = (waId) => btoa(waId);

const fetchMessages = async (waId, page = 1) => {
  setLoadingMessages(true);
  try {
    const encoded = encodeWaId(waId);
    const response = await axios.get(`${API}/contact-chat/${encoded}?page=${page}`);
    setMessages(response.data.data.data.reverse()); // Reverse for bottom-to-top
    setNextMessagesPage(response.data.data.next_page_url);
  } catch (error) {
    console.error('Error fetching messages:', error);
  } finally {
    setLoadingMessages(false);
  }
};
```

#### C. Infinite Scroll Implementation

**For Contacts List (scroll to bottom):**
- Detect scroll to bottom
- If `next_page_url` exists, fetch next page
- Append new contacts to list

**For Messages (scroll to top):**
- Detect scroll to top
- If `next_page_url` exists, fetch older messages
- Prepend messages to top of list
- Maintain scroll position

---

## Data Flow Summary

1. **Page Load:** 
   - Fetch first page of contacts
   - Show loading spinner
   - Display contacts list

2. **Contact Selection:**
   - User clicks contact
   - Encode `wa_id` to base64
   - Fetch messages for that contact
   - Show loading spinner
   - Display messages (oldest first, scrolled to bottom)

3. **Scroll for More Contacts:**
   - User scrolls contact list to bottom
   - Check if `next_page_url` exists
   - Fetch next page
   - Append to contacts

4. **Scroll for Older Messages:**
   - User scrolls messages to top
   - Check if `next_page_url` exists
   - Fetch older messages
   - Prepend to messages
   - Maintain scroll position

---

## Error Handling

- **Network errors:** Show toast notification
- **Auth errors:** Log out or show auth error
- **API errors:** Display user-friendly message
- **Empty states:** Show "No contacts" or "No messages"

---

## Testing Checklist

- [ ] Contacts load on page load
- [ ] Loading spinner shows during fetch
- [ ] Contact selection opens chat
- [ ] Messages display correctly (incoming left, outgoing right)
- [ ] Message status icons show correctly
- [ ] Infinite scroll works for contacts (bottom)
- [ ] Infinite scroll works for messages (top)
- [ ] Back button works on mobile
- [ ] Mobile responsive layout
- [ ] Error handling for failed API calls

---

## Next Steps

1. Store Bearer token in backend `.env`
2. Create backend proxy endpoints
3. Integrate frontend with backend APIs
4. Remove mock data files
5. Test pagination and infinite scroll
6. Handle edge cases and errors
