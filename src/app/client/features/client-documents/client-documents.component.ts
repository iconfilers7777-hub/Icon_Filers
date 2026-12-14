import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { AuthService, User } from 'src/app/auth/auth.service';

interface ClientDocument {
  id: number;
  fileName: string;
  documentType: string;
  uploadedAt: string;
}

@Component({
  selector: 'app-client-documents',
  templateUrl: './client-documents.component.html',
  styleUrls: ['./client-documents.component.scss']
})
export class ClientDocumentsComponent implements OnInit {

  /* ===============================
     LOGGED-IN CLIENT INFO
     =============================== */
  clientId!: string;        // GUID
  clientName = '';
  clientEmail = '';
  uploadMessage = '';
  uploadError = '';

  private api = environment.apiBaseUrl; // https://iconfilers.club/IconFilers/api

  /* ===============================
     DOCUMENT STATE
     =============================== */
  documentTypes: string[] = [];
  documentType = '';

  selectedFiles: File[] = [];
  isDragOver = false;
  uploading = false;

  documents: ClientDocument[] = [];
  filteredDocuments: ClientDocument[] = [];
  search = '';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /* ===============================
     AUTH HEADER (Bearer Token)
     =============================== */
  private authOptions(removeContentType = false) {
    const token = this.authService.getToken();
    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    // DO NOT set Content-Type for FormData
    if (removeContentType) {
      headers = headers.delete('Content-Type');
    }

    return { headers };
  }

  /* ===============================
     INIT
     =============================== */
  ngOnInit(): void {
    const user: User | null = this.authService.getUser();

    console.log('[ClientDocuments] user:', user);

    if (!user || (!user.id && !user.email)) {
      console.error('[ClientDocuments] Logged-in user missing');
      this.uploadError = 'Your session is missing user details. Please log in again.';
      return;
    }
    this.clientEmail = user.email || '';

    this.clientName = [user.firstName, user.lastName].filter(Boolean).join(' ');
    this.loadDocumentTypes();

    // The login user id is not necessarily the Client record id.
    // Resolve the real client id via GET /Clients/by-email/{email}/details,
    // falling back to the user id if the lookup fails.
    const fallbackId = user.id ? String(user.id) : '';
    if (!user.email) {
      this.clientId = fallbackId;
      this.loadDocuments();
      return;
    }

    const url = `${this.api}/Clients/by-email/${encodeURIComponent(user.email)}/details`;
    this.http.get<any>(url, this.authOptions()).subscribe({
      next: res => {
        const c = res?.client ?? res?.clientDetails ?? res?.data ?? res ?? {};
        const id = c.id ?? c.clientId ?? c.Id ?? c.ClientId;
        this.clientId = id ? String(id) : fallbackId;
        this.loadDocuments();
      },
      error: err => {
        console.warn('[ClientDocuments] by-email lookup failed, using user id', err);
        this.clientId = fallbackId;
        this.loadDocuments();
      }
    });
  }

  /* ===============================
     LOAD DOCUMENT TYPES
     =============================== */
  private loadDocumentTypes(): void {
    const url = `${this.api}/WorkFlow/GetTypes`;

    this.http.get<{ type: string }[]>(url, this.authOptions()).subscribe({
      next: res => {
        this.documentTypes = (res || []).map(x => x.type);
      },
      error: err => console.error('[ClientDocuments] Load types error', err)
    });
  }

  /* ===============================
     LOAD CLIENT DOCUMENTS
     =============================== */
  loadDocuments(): void {
    // Prefer the email-based route (no client-id lookup needed):
    // GET /clients/by-email/{email}/documents/list → [{ id, filePath, documentType, uploadedAt }]
    const url = this.clientEmail
      ? `${this.api}/clients/by-email/${encodeURIComponent(this.clientEmail)}/documents/list`
      : this.clientId ? `${this.api}/clients/${this.clientId}/documents/list` : '';
    if (!url) return;

    this.http.get<any[]>(url, this.authOptions()).subscribe({
      next: docs => {
        const list = Array.isArray(docs) ? docs : ((docs as any)?.documents ?? (docs as any)?.data ?? []);
        this.documents = list.map((d: any) => ({
          id: d.id,
          fileName: d.fileName || (d.filePath || '').split('/').pop() || '',
          documentType: d.documentType || '',
          uploadedAt: d.uploadedAt
        }));
        this.applyFilter();
      },
      error: err => {
        console.error('[ClientDocuments] Load documents error', err);
        this.documents = this.filteredDocuments = [];
      }
    });
  }

  /* ===============================
     SEARCH
     =============================== */
  applyFilter(): void {
    const term = (this.search || '').toLowerCase();

    this.filteredDocuments = !term
      ? this.documents
      : this.documents.filter(d =>
          (d.fileName || '').toLowerCase().includes(term) ||
          (d.documentType || '').toLowerCase().includes(term)
        );
  }

  /* ===============================
     FILE HANDLING
     =============================== */
  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    this.selectedFiles = [...this.selectedFiles, ...files];
    input.value = ''; // allow re-selecting the same file
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDragOver = false;
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragOver = false;

    if (e.dataTransfer?.files?.length) {
      this.selectedFiles = [
        ...this.selectedFiles,
        ...Array.from(e.dataTransfer.files)
      ];
    }
  }

  clearSelected() {
    this.selectedFiles = [];
  }

  removeSelected(i: number) {
    this.selectedFiles.splice(i, 1);
    this.selectedFiles = [...this.selectedFiles];
  }

  /* ===============================
     UPLOAD DOCUMENTS (POST)
     =============================== */
upload(): void {
    if (this.uploading) return;
    this.uploadMessage = this.uploadError = '';

    if (!this.documentType || !this.selectedFiles.length) {
      this.uploadError = 'Choose a document type and at least one file.';
      return;
    }

    // POST /clients/by-email/{email}/documents (multipart: files[], documentType)
    // Fallback: POST /clients/{clientId}/documents
    const url = this.clientEmail
      ? `${this.api}/clients/by-email/${encodeURIComponent(this.clientEmail)}/documents`
      : this.clientId ? `${this.api}/clients/${this.clientId}/documents` : '';
    if (!url) {
      this.uploadError = 'Could not identify your client account. Please log in again.';
      return;
    }

    const formData = new FormData();
    this.selectedFiles.forEach(file => formData.append('files', file, file.name));
    formData.append('documentType', this.documentType);

    this.uploading = true;
    this.http.post(url, formData, this.authOptions(true)).subscribe({
      next: () => {
        const n = this.selectedFiles.length;
        this.uploading = false;
        this.selectedFiles = [];
        this.documentType = '';
        this.uploadMessage = `${n} file${n > 1 ? 's' : ''} uploaded successfully.`;
        this.loadDocuments();
      },
      error: err => {
        this.uploading = false;
        console.error('[ClientDocuments] upload ERROR', err);
        const e = err?.error;
        this.uploadError =
          (typeof e === 'string' && e) || e?.message || e?.title ||
          (err?.status === 401 ? 'Your session has expired. Please log in again.'
            : err?.status === 413 ? 'File is too large.'
            : 'Upload failed. Please try again.');
      }
    });
  }


  /* ===============================
     DOWNLOAD
     =============================== */
  download(doc: ClientDocument): void {
    // Backend route: GET /clients/{clientId}/documents/DownloadClientDocument?fileName=...
    const url =
      `${this.api}/clients/${this.clientId}/documents/DownloadClientDocument` +
      `?fileName=${encodeURIComponent(doc.fileName)}`;

    this.http.get(url, {
      ...this.authOptions(),
      responseType: 'blob'
    }).subscribe({
      next: blob => {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = doc.fileName;
        a.click();
        URL.revokeObjectURL(objectUrl);
      },
      error: err => console.error('[ClientDocuments] Download error', err)
    });
  }

  /* ===============================
     DELETE
     =============================== */
  delete(doc: ClientDocument): void {
    if (!confirm(`Delete "${doc.fileName}"?`)) return;

    const url = `${this.api}/clients/${this.clientId}/documents/${doc.id}`;

    this.http.delete(url, this.authOptions()).subscribe({
      next: () => this.loadDocuments(),
      error: err => console.error('[ClientDocuments] Delete error', err)
    });
  }
}
