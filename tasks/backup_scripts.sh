#!/bin/bash

# Bash Task: Backup and restore userData.json file
#
# Usage:
# 1. Make script executable: chmod +x backup_scripts.sh
# 2. Backup: ./backup_scripts.sh backup
# 3. Restore: ./backup_scripts.sh restore [days_ago]

BACKUP_DIR="backup"
USER_DATA_FILE="userData.json"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"


# ============================================
# Task 1: Backup userData.json to backup folder
# ============================================
backup_user_data() {
    # Create backup directory if it doesn't exist
    if [ ! -d "$BACKUP_DIR" ]; then
        mkdir -p "$BACKUP_DIR"
        echo "Created backup directory: $BACKUP_DIR"
    fi
    
    # Check if source file exists
    if [ ! -f "$USER_DATA_FILE" ]; then
        echo "Error: File $USER_DATA_FILE does not exist"
        return 1
    fi
    
    # Generate backup filename with timestamp
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    BACKUP_FILE="$BACKUP_DIR/userData_${TIMESTAMP}.json"
    
    # Perform backup
    cp "$USER_DATA_FILE" "$BACKUP_FILE"
    
    if [ $? -eq 0 ]; then
        echo "✓ Backup successful: $BACKUP_FILE"
        echo "  Source file: $USER_DATA_FILE"
        echo "  Backup time: $(date)"
        
        # Optional: Create symlink to latest backup
        LATEST_LINK="$BACKUP_DIR/userData_latest.json"
        ln -sf "$(basename "$BACKUP_FILE")" "$LATEST_LINK"
        echo "  Latest backup link: $LATEST_LINK"
        
        return 0
    else
        echo "✗ Backup failed"
        return 1
    fi
}


# ============================================
# Task 2: Restore backup from 5 days ago (or specified days)
# ============================================
restore_user_data() {
    local days_ago=${1:-5}  # Default 5 days ago
    
    # Check if backup directory exists
    if [ ! -d "$BACKUP_DIR" ]; then
        echo "Error: Backup directory $BACKUP_DIR does not exist"
        return 1
    fi
    
    # Calculate target date (format: YYYYMMDD)
    TARGET_DATE=$(date -v-${days_ago}d +"%Y%m%d" 2>/dev/null || date -d "${days_ago} days ago" +"%Y%m%d" 2>/dev/null)
    
    if [ -z "$TARGET_DATE" ]; then
        echo "Error: Cannot calculate target date"
        return 1
    fi
    
    echo "Looking for backup from ${days_ago} days ago (date: $TARGET_DATE)..."
    
    # Find backup file matching the date
    # Use find to locate backups from target date or earlier
    BACKUP_FILE=$(find "$BACKUP_DIR" -name "userData_${TARGET_DATE}_*.json" | head -n 1)
    
    # If exact date not found, find closest one (not earlier than target date)
    if [ -z "$BACKUP_FILE" ]; then
        echo "Exact date backup not found, searching for closest backup..."
        BACKUP_FILE=$(find "$BACKUP_DIR" -name "userData_*.json" -type f | \
            awk -F'_' -v target="$TARGET_DATE" '{
                date = $2
                if (date >= target) print $0
            }' | sort | head -n 1)
    fi
    
    # If still not found, find closest to target date (including earlier ones)
    if [ -z "$BACKUP_FILE" ]; then
        echo "Searching for closest backup (may be earlier than target date)..."
        BACKUP_FILE=$(find "$BACKUP_DIR" -name "userData_*.json" -type f | sort -r | head -n 1)
    fi
    
    if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
        echo "Error: Backup file from ${days_ago} days ago not found"
        echo "Available backup files:"
        ls -lh "$BACKUP_DIR"/userData_*.json 2>/dev/null | awk '{print "  " $9 " (" $5 ")"}'
        return 1
    fi
    
    # Display backup file info
    BACKUP_DATE=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$BACKUP_FILE" 2>/dev/null || \
                  stat -c "%y" "$BACKUP_FILE" 2>/dev/null | cut -d'.' -f1)
    
    echo "Found backup file: $BACKUP_FILE"
    echo "Backup time: $BACKUP_DATE"
    
    # Confirm restore operation
    read -p "Are you sure you want to restore this backup? (y/N): " confirm
    if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
        echo "Restore operation cancelled"
        return 0
    fi
    
    # Backup current file if it exists
    if [ -f "$USER_DATA_FILE" ]; then
        CURRENT_BACKUP="$BACKUP_DIR/userData_before_restore_$(date +%Y%m%d_%H%M%S).json"
        cp "$USER_DATA_FILE" "$CURRENT_BACKUP"
        echo "Current file backed up to: $CURRENT_BACKUP"
    fi
    
    # Perform restore
    cp "$BACKUP_FILE" "$USER_DATA_FILE"
    
    if [ $? -eq 0 ]; then
        echo "✓ Restore successful: $USER_DATA_FILE"
        echo "  From backup: $BACKUP_FILE"
        return 0
    else
        echo "✗ Restore failed"
        return 1
    fi
}


# ============================================
# List all backups
# ============================================
list_backups() {
    if [ ! -d "$BACKUP_DIR" ]; then
        echo "Backup directory does not exist: $BACKUP_DIR"
        return 1
    fi
    
    echo "Available backup files:"
    echo "----------------------------------------"
    
    if [ -z "$(ls -A "$BACKUP_DIR"/userData_*.json 2>/dev/null)" ]; then
        echo "No backup files found"
        return 0
    fi
    
    # List backup files, sorted by time
    find "$BACKUP_DIR" -name "userData_*.json" -type f -exec ls -lh {} \; | \
        awk '{print $9, "(" $5 ", " $6 " " $7 " " $8 ")"}' | \
        sort -k2 -r
}


# ============================================
# Cleanup old backups (keep most recent N)
# ============================================
cleanup_backups() {
    local keep_count=${1:-10}  # Default keep 10 most recent backups
    
    if [ ! -d "$BACKUP_DIR" ]; then
        echo "Backup directory does not exist"
        return 1
    fi
    
    BACKUP_COUNT=$(find "$BACKUP_DIR" -name "userData_*.json" -type f | wc -l)
    
    if [ "$BACKUP_COUNT" -le "$keep_count" ]; then
        echo "Backup count ($BACKUP_COUNT) does not exceed keep count ($keep_count), no cleanup needed"
        return 0
    fi
    
    echo "Found $BACKUP_COUNT backup files, keeping most recent $keep_count..."
    
    # Delete oldest backups
    find "$BACKUP_DIR" -name "userData_*.json" -type f -exec ls -t {} + | \
        tail -n +$((keep_count + 1)) | \
        while read -r file; do
            echo "Deleting: $file"
            rm "$file"
        done
    
    echo "Cleanup completed"
}


# ============================================
# Main program
# ============================================
main() {
    case "${1:-backup}" in
        backup)
            backup_user_data
            ;;
        restore)
            restore_user_data "${2:-5}"
            ;;
        list)
            list_backups
            ;;
        cleanup)
            cleanup_backups "${2:-10}"
            ;;
        *)
            echo "Usage: $0 {backup|restore [days_ago]|list|cleanup [keep_count]}"
            echo ""
            echo "Commands:"
            echo "  backup              - Backup userData.json"
            echo "  restore [days_ago]  - Restore backup from specified days ago (default 5 days)"
            echo "  list                - List all backups"
            echo "  cleanup [count]     - Cleanup old backups, keep most recent N (default 10)"
            echo ""
            echo "Examples:"
            echo "  $0 backup           # Create backup"
            echo "  $0 restore 5        # Restore backup from 5 days ago"
            echo "  $0 restore 3        # Restore backup from 3 days ago"
            echo "  $0 list             # List all backups"
            echo "  $0 cleanup 5        # Cleanup old backups, keep only 5 most recent"
            exit 1
            ;;
    esac
}

main "$@"
