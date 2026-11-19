#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_ACCOUNTS 100

// Define the Account structure
struct Account {
    int accountNumber;    // Account number
    char name[100];       // Account holder's name
    float balance;        // Account balance
    char password[100];   // Account password
};

// Declare global variables
struct Account accounts[MAX_ACCOUNTS]; // Array to store accounts
int accountCount = 0;                  // Counter for the number of accounts

// Function prototypes
void createAccount();                  // Function to create a new account
void deposit(struct Account *account); // Function to deposit money into an account
void withdraw(struct Account *account);// Function to withdraw money from an account
void checkBalance(struct Account *account); // Function to check account balance
void transfer();                       // Function to transfer money between accounts
struct Account* authenticate();        // Function to authenticate a user

// Function to clear the input buffer
void clearInputBuffer() {
    int c;
    while ((c = getchar()) != '\n' && c != EOF); // Clear input buffer until it encounters a newline character ('\n') or the end of the file
}

// Main function
int main() {
    int choice; // Variable to store user choice

    while (1) { // Infinite loop for the menu
        // Display the menu
        printf("\nBank Management System\n");
        printf("1. Register Account\n");
        printf("2. Login to Account\n");
        printf("3. Exit\n");
        printf("Enter your choice: ");
        if (scanf("%d", &choice) != 1) { // Read user choice
            printf("Invalid input! Please enter a number.\n");
            clearInputBuffer();
            continue;
        }
        clearInputBuffer();

        switch (choice) {
            case 1:
                createAccount();
                break;
            case 2: {
                struct Account *account = authenticate();
                if (account == NULL) {
                    printf("Authentication failed! Exiting...\n");
                    continue;
                }

                while (1) {
                    printf("\nBank Management System\n");
                    printf("1. Deposit Money\n");
                    printf("2. Withdraw Money\n");
                    printf("3. Check Balance\n");
                    printf("4. Transfer Money\n");
                    printf("5. Logout\n");
                    printf("Enter your choice: ");
                    if (scanf("%d", &choice) != 1) {
                        printf("Invalid input! Please enter a number.\n");
                        clearInputBuffer();
                        continue;
                    }
                    clearInputBuffer();

                    switch (choice) {
                        case 1:
                            deposit(account);
                            break;
                        case 2:
                            withdraw(account);
                            break;
                        case 3:
                            checkBalance(account);
                            break;
                        case 4:
                            transfer();
                            break;
                        case 5:
                            goto logout;
                        default:
                            printf("Invalid choice! Please try again.\n");
                    }
                }
                logout:
                break;
            }
            case 3:
                printf("Exiting the program. Goodbye!\n");
                exit(0);
            default:
                printf("Invalid choice! Please try again.\n");
        }
    }

    return 0;
}

// Function to create a new account
void createAccount() {
    if (accountCount >= MAX_ACCOUNTS) {
        printf("Maximum number of accounts reached!\n");
        return;
    }

    struct Account newAccount;
    newAccount.accountNumber = accountCount + 1;
    printf("Enter name: ");
    fgets(newAccount.name, sizeof(newAccount.name), stdin);
    newAccount.name[strcspn(newAccount.name, "\n")] = 0; // Remove newline character
    printf("Enter password: ");
    fgets(newAccount.password, sizeof(newAccount.password), stdin);
    newAccount.password[strcspn(newAccount.password, "\n")] = 0; // Remove newline character
    newAccount.balance = 0.0;

    accounts[accountCount++] = newAccount;
    printf("Account created successfully! Your account number is %d\n", newAccount.accountNumber);
}

// Function to deposit money into an account
void deposit(struct Account *account) {
    float amount;
    printf("Enter amount to deposit: ");
    scanf("%f", &amount);
    clearInputBuffer();

    if (amount <= 0) {
        printf("Invalid amount! Please enter a positive number.\n");
        return;
    }

    account->balance += amount;
    printf("Amount deposited successfully! New balance: %.2f\n", account->balance);
}

// Function to withdraw money from an account
void withdraw(struct Account *account) {
    float amount;
    printf("Enter amount to withdraw: ");
    scanf("%f", &amount);
    clearInputBuffer();

    if (amount <= 0) {
        printf("Invalid amount! Please enter a positive number.\n");
        return;
    }

    if (amount > account->balance) {
        printf("Insufficient balance!\n");
        return;
    }

    account->balance -= amount;
    printf("Amount withdrawn successfully! New balance: %.2f\n", account->balance);
}

// Function to check account balance
void checkBalance(struct Account *account) {
    printf("Current balance: %.2f\n", account->balance);
}

// Function to transfer money between accounts
void transfer() {
    int fromAccountNumber, toAccountNumber;
    float amount;

    printf("Enter your account number: ");
    scanf("%d", &fromAccountNumber);
    clearInputBuffer();

    printf("Enter recipient's account number: ");
    scanf("%d", &toAccountNumber);
    clearInputBuffer();

    printf("Enter amount to transfer: ");
    scanf("%f", &amount);
    clearInputBuffer();

    if (fromAccountNumber <= 0 || fromAccountNumber > accountCount ||
        toAccountNumber <= 0 || toAccountNumber > accountCount) {
        printf("Invalid account number!\n");
        return;
    }

    if (amount <= 0) {
        printf("Invalid amount! Please enter a positive number.\n");
        return;
    }

    struct Account *fromAccount = &accounts[fromAccountNumber - 1];
    struct Account *toAccount = &accounts[toAccountNumber - 1];

    if (amount > fromAccount->balance) {
        printf("Insufficient balance!\n");
        return;
    }

    fromAccount->balance -= amount;
    toAccount->balance += amount;
    printf("Amount transferred successfully! New balance: %.2f\n", fromAccount->balance);
}

// Function to authenticate a user
struct Account* authenticate() {
    int accountNumber;
    char password[100];

    printf("Enter account number: ");
    scanf("%d", &accountNumber);
    clearInputBuffer();

    if (accountNumber <= 0 || accountNumber > accountCount) {
        printf("Invalid account number!\n");
        return NULL;
    }

    printf("Enter password: ");
    fgets(password, sizeof(password), stdin);
    password[strcspn(password, "\n")] = 0; // Remove newline character
    struct Account *account = &accounts[accountNumber - 1];
    if (strcmp(account->password, password) != 0) {
        printf("Incorrect password!\n");
        return NULL;
    }

    return account;
}