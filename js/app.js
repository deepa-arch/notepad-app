class NotePadApp {
    constructor() {
        this.notes = [];
        this.currentNoteId = null;
        this.autoSaveTimeout = null;
        
        this.initializeElements();
        this.loadNotes();
        this.attachEventListeners();
        this.renderNotesList();
    }

    initializeElements() {
        this.newNoteBtn = document.getElementById('newNoteBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.importBtn = document.getElementById('importBtn');
        this.importFile = document.getElementById('importFile');
        this.deleteBtn = document.getElementById('deleteBtn');
        this.notesList = document.getElementById('notesList');
        this.emptyState = document.getElementById('emptyState');
        this.editorContainer = document.getElementById('editorContainer');
        this.noteTitle = document.getElementById('noteTitle');
        this.noteContent = document.getElementById('noteContent');
        this.lastModified = document.getElementById('lastModified');
    }

    attachEventListeners() {
        this.newNoteBtn.addEventListener('click', () => this.createNewNote());
        this.exportBtn.addEventListener('click', () => this.exportNotes());
        this.importBtn.addEventListener('click', () => this.importFile.click());
        this.importFile.addEventListener('change', (e) => this.importNotes(e));
        this.deleteBtn.addEventListener('click', () => this.deleteCurrentNote());
        
        this.noteTitle.addEventListener('input', () => this.handleNoteEdit());
        this.noteContent.addEventListener('input', () => this.handleNoteEdit());
    }

    loadNotes() {
        const storedNotes = localStorage.getItem('notes');
        if (storedNotes) {
            try {
                const data = JSON.parse(storedNotes);
                this.notes = data.notes || [];
            } catch (e) {
                console.error('Error loading notes:', e);
                this.notes = [];
            }
        }
    }

    saveNotes() {
        const data = { notes: this.notes };
        localStorage.setItem('notes', JSON.stringify(data));
    }

    generateId() {
        return 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    createNewNote() {
        const newNote = {
            id: this.generateId(),
            title: 'Untitled Note',
            content: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        this.notes.unshift(newNote);
        this.saveNotes();
        this.renderNotesList();
        this.openNote(newNote.id);
    }

    openNote(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note) return;

        this.currentNoteId = noteId;
        this.emptyState.style.display = 'none';
        this.editorContainer.style.display = 'flex';

        this.noteTitle.value = note.title;
        this.noteContent.value = note.content;
        this.updateLastModified(note.updated_at);

        this.updateActiveNoteInList();
    }

    handleNoteEdit() {
        if (!this.currentNoteId) return;

        clearTimeout(this.autoSaveTimeout);
        
        this.autoSaveTimeout = setTimeout(() => {
            const note = this.notes.find(n => n.id === this.currentNoteId);
            if (!note) return;

            note.title = this.noteTitle.value.trim() || 'Untitled Note';
            note.content = this.noteContent.value;
            note.updated_at = new Date().toISOString();

            this.saveNotes();
            this.renderNotesList();
            this.updateLastModified(note.updated_at);
        }, 500);
    }

    deleteCurrentNote() {
        if (!this.currentNoteId) return;

        if (confirm('Are you sure you want to delete this note?')) {
            this.notes = this.notes.filter(n => n.id !== this.currentNoteId);
            this.saveNotes();
            this.renderNotesList();

            this.currentNoteId = null;
            this.editorContainer.style.display = 'none';
            this.emptyState.style.display = 'flex';
        }
    }

    renderNotesList() {
        this.notesList.innerHTML = '';

        if (this.notes.length === 0) {
            this.notesList.innerHTML = '<p style="text-align: center; color: #95a5a6; padding: 1rem;">No notes yet</p>';
            return;
        }

        this.notes.forEach(note => {
            const noteItem = document.createElement('div');
            noteItem.className = 'note-item';
            if (note.id === this.currentNoteId) {
                noteItem.classList.add('active');
            }

            const preview = note.content.substring(0, 60) || 'No content';
            const date = new Date(note.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

            noteItem.innerHTML = `
                <div class="note-item-title">${this.escapeHtml(note.title)}</div>
                <div class="note-item-preview">${this.escapeHtml(preview)}</div>
                <div class="note-item-date">${date}</div>
            `;

            noteItem.addEventListener('click', () => this.openNote(note.id));
            this.notesList.appendChild(noteItem);
        });
    }

    updateActiveNoteInList() {
        const allItems = this.notesList.querySelectorAll('.note-item');
        allItems.forEach((item, index) => {
            if (this.notes[index] && this.notes[index].id === this.currentNoteId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    updateLastModified(timestamp) {
        const date = new Date(timestamp);
        const formatted = date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        this.lastModified.textContent = `Last modified: ${formatted}`;
    }

    exportNotes() {
        const data = { notes: this.notes };
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'notes.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        alert('Notes exported successfully!');
    }

    importNotes(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (!data.notes || !Array.isArray(data.notes)) {
                    throw new Error('Invalid format');
                }

                const validNotes = data.notes.filter(note => 
                    note.id && note.title && note.content !== undefined &&
                    note.created_at && note.updated_at
                );

                if (validNotes.length === 0) {
                    throw new Error('No valid notes found');
                }

                if (confirm(`Import ${validNotes.length} note(s)? This will replace your current notes.`)) {
                    this.notes = validNotes;
                    this.saveNotes();
                    this.renderNotesList();
                    
                    this.currentNoteId = null;
                    this.editorContainer.style.display = 'none';
                    this.emptyState.style.display = 'flex';
                    
                    alert('Notes imported successfully!');
                }
            } catch (error) {
                alert('Error importing notes: Invalid file format');
                console.error('Import error:', error);
            }
        };

        reader.readAsText(file);
        event.target.value = '';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new NotePadApp();
});