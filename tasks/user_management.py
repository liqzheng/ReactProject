"""
Python Task: User Data Management
Manage user data using userData.json file
"""

import json
import os
from datetime import datetime
from typing import Dict, Optional, List


USER_DATA_FILE = "userData.json"


def load_user_data() -> List[Dict]:
    """
    Load user data file
    
    Returns:
        List[Dict]: List of user data, returns empty list if file doesn't exist or is empty
    """
    if not os.path.exists(USER_DATA_FILE):
        return []
    
    try:
        with open(USER_DATA_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except (json.JSONDecodeError, IOError) as e:
        print(f"Error loading user data: {e}")
        return []


def save_user_data(data: List[Dict]) -> bool:
    """
    Save user data to file
    
    Args:
        data: List of user data to save
        
    Returns:
        bool: Whether save was successful
    """
    try:
        with open(USER_DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        return True
    except IOError as e:
        print(f"Error saving user data: {e}")
        return False


def validate_user_fields(user: Dict) -> Dict:
    """
    Validate and fix user fields, handle missing or abnormal fields
    
    Args:
        user: User data dictionary
        
    Returns:
        Dict: Validated and fixed user data
    """
    # Define required fields and their default values
    required_fields = {
        'user_id': None,
        'username': '',
        'email': '',
        'last_access': None,
        'created_at': datetime.now().isoformat()
    }
    
    # Create new user dictionary, fill missing fields with default values
    validated_user = {}
    
    for field, default_value in required_fields.items():
        if field in user:
            value = user[field]
            # Validate field value
            if field == 'email':
                # Simple email validation
                if not isinstance(value, str) or '@' not in value:
                    print(f"Warning: Invalid email format '{value}', using default value")
                    value = default_value
            elif field == 'last_access' or field == 'created_at':
                # DateTime field validation
                if value is None:
                    value = datetime.now().isoformat()
                elif not isinstance(value, str):
                    try:
                        value = datetime.fromisoformat(str(value))
                        value = value.isoformat()
                    except (ValueError, AttributeError):
                        print(f"Warning: Invalid datetime format '{value}', using current time")
                        value = datetime.now().isoformat()
            validated_user[field] = value
        else:
            # Field missing, use default value
            validated_user[field] = default_value
            print(f"Info: Missing field '{field}', using default value")
    
    # Keep other non-required fields
    for key, value in user.items():
        if key not in validated_user:
            validated_user[key] = value
    
    return validated_user


def add_user(user: Dict) -> bool:
    """
    Task 1: Add new user to JSON file
    
    Args:
        user: User data dictionary, should contain at least username and email
        
    Returns:
        bool: Whether add was successful
        
    Example:
        add_user({
            'username': 'john_doe',
            'email': 'john@example.com'
        })
    """
    # Load existing data
    users = load_user_data()
    
    # Validate and fix user fields
    validated_user = validate_user_fields(user)
    
    # Check if username already exists
    username = validated_user.get('username')
    if username:
        existing_user = next((u for u in users if u.get('username') == username), None)
        if existing_user:
            print(f"Error: Username '{username}' already exists")
            return False
    
    # Generate user_id if not provided
    if not validated_user.get('user_id'):
        max_id = max([u.get('user_id', 0) for u in users], default=0)
        validated_user['user_id'] = max_id + 1
    
    # Set created_at if not provided
    if not validated_user.get('created_at'):
        validated_user['created_at'] = datetime.now().isoformat()
    
    # Set last access time
    validated_user['last_access'] = datetime.now().isoformat()
    
    # Add to list
    users.append(validated_user)
    
    # Save to file
    if save_user_data(users):
        print(f"Successfully added user: {validated_user.get('username')}")
        return True
    else:
        return False


def get_last_access_user() -> Optional[Dict]:
    """
    Task 2: Find the user who last accessed the system
    
    Returns:
        Optional[Dict]: Last accessed user data, returns None if no users exist
        
    Example:
        last_user = get_last_access_user()
        if last_user:
            print(f"Last accessed user: {last_user['username']}")
    """
    users = load_user_data()
    
    if not users:
        print("No user data")
        return None
    
    # Filter users with last_access field
    users_with_access = [u for u in users if u.get('last_access')]
    
    if not users_with_access:
        print("No users with access records found")
        return None
    
    # Find last accessed user (sorted by last_access)
    try:
        last_user = max(
            users_with_access,
            key=lambda u: datetime.fromisoformat(u['last_access'])
        )
        return last_user
    except (ValueError, KeyError) as e:
        print(f"Error processing access time: {e}")
        return None


def update_user_last_access(username: str) -> bool:
    """
    Update user's last access time
    
    Args:
        username: Username
        
    Returns:
        bool: Whether update was successful
    """
    users = load_user_data()
    
    user = next((u for u in users if u.get('username') == username), None)
    if not user:
        print(f"User '{username}' does not exist")
        return False
    
    user['last_access'] = datetime.now().isoformat()
    
    return save_user_data(users)


# Usage example
if __name__ == "__main__":
    # Example 1: Add new users
    print("=== Adding New Users ===")
    add_user({
        'username': 'alice',
        'email': 'alice@example.com'
    })
    
    add_user({
        'username': 'bob',
        'email': 'bob@example.com',
        'role': 'admin'  # Additional field
    })
    
    # Test handling of missing fields
    add_user({
        'username': 'charlie',
        # email missing, will use default value
    })
    
    # Update access time
    print("\n=== Updating Access Time ===")
    update_user_last_access('alice')
    update_user_last_access('bob')
    
    # Example 2: Get last accessed user
    print("\n=== Finding Last Accessed User ===")
    last_user = get_last_access_user()
    if last_user:
        print(f"Last accessed user: {last_user['username']}")
        print(f"Last access time: {last_user['last_access']}")
