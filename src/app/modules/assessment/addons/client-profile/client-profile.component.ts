import { Component, ElementRef, EventEmitter, Input, OnInit, Output, SimpleChanges, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, FormControl, Validators, ValidatorFn, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Country, Countries, CountriesCodes } from '@custom/models/country';
import { AssessmentService } from '../../services/assessment.service';
import { DatasourcesService } from '@custom/services/datasources.service';
import { Client } from '@custom/models/client';
import { th } from 'date-fns/locale';
import { GeneralService } from '@custom/services/general.service';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { AppObserverService } from '@custom/services/app-observer.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatOptionModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { emailValidator, nonArabicValidator, spaceValidator } from '@custom/validators/validators';

@Component({
    selector: 'app-client-profile',
    templateUrl: './client-profile.component.html',
    styleUrls: ['./client-profile.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: true,
    imports: [FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, NgClass, MatMenuModule, MatSelectModule, MatButtonModule, MatIconModule, NgIf, NgFor, MatOptionModule]
})
export class ClientProfileComponent implements OnInit {
    @ViewChild('timezone2SearchInput') timezone2SearchInput: ElementRef;
    clientForm!: FormGroup;
    countries = Countries;
    countries2 = Countries;
    countriesCodes = CountriesCodes;

    @Input() client;
    @Input() flag;

    @Output() modifiedClient: EventEmitter<Client> = new EventEmitter<Client>();
    isLoading = false;
    country = Country;
    validated = false;

    @ViewChild('countrySearchInput') countrySearchInput: ElementRef;

    newEmailFormControl = new FormControl('', [emailValidator]);
    get currentEmails(){ return this.clientForm.getRawValue().email.split(',').filter(e => e);};

    constructor(
        private _formBuilder: FormBuilder,
        private _assessment: AssessmentService,
        private _datasource: DatasourcesService,
        private _generalService: GeneralService,
        private _fuseConfirmationService: FuseConfirmationService,
        private _appObserver: AppObserverService
    ) {}

    ngOnInit(): void {
        this.initializeForm();
    }

    ngOnChanges(): void {
        if (this.client && this.flag > 0) this.retrieveClient(this.client);

        if (this.flag >= 1) this.emitClient();
    }

    initializeForm(): void {
        this.clientForm = this._formBuilder.group({
            firstName: ['', [Validators.required, spaceValidator, nonArabicValidator]],
            lastName: ['', [Validators.required, spaceValidator, nonArabicValidator]],
            phone1: ['', Validators.required],
            _phone1Country: ['', Validators.required],
            email: ['', Validators.required],
            country: ['', Validators.required],
            // now it is optional may be required later
            // city: ['', Validators.required],
            // address: ['', Validators.required],
            // zipCode: ['', Validators.required],
            city: [''],
            address: [''],
            zipCode: [''],
        });

        // Update Validity and validators when phone country is changed
        this.clientForm.get('_phone1Country')?.valueChanges.subscribe(code => {
            const country = this.codeOfCountry(code);
            if (!country) return;

            this.clientForm.get('phone1')?.setValidators([
                Validators.required,
                Validators.pattern('^[0-9]*$'),
                Validators.minLength(country.phoneMinLength),
                Validators.maxLength(country.phoneMaxLength),
            ]);
            this.clientForm.get('phone1')?.updateValueAndValidity();
        });
    }

    /**
     * Remove Email ------------------------------------------------------------
     */
    removeEmail(email: string): void
    {
        const emailsArr: string[] = this.clientForm.getRawValue().email.split(',');

        emailsArr.splice(emailsArr.indexOf(email), 1);

        this.clientForm.patchValue({email: emailsArr.join()});
        this.emitClient();
    }

    /**
     * Add Email ------------------------------------------------------------
     */
    addEmail(): void
    {
        if (this.newEmailFormControl.valid)
        {
            this.clientForm.patchValue({
                email: [...new Set(this.clientForm.getRawValue().email.split(',').concat(this.newEmailFormControl.getRawValue()))]
                        .filter(e => e)
                        .join()
            });
            this.emitClient();
            this.newEmailFormControl.patchValue('');
            this.newEmailFormControl.markAsUntouched();
        }
    }

    retrieveClient(client: Client): void {
        this.clientForm.patchValue({
            firstName: client.firstName,
            lastName: client.lastName,
            phone1: client?.phone1?.toString().replace(this.codeOfCountry(client?._phone1Country)?.countryCode, ''),
            _phone1Country: client._phone1Country,
            email: client.email,
            country: client._country,
            address: client.address,
            city: client.city,
            zipCode: client.zipCode,
        });
    }

    searchForTimezone2(event) {
        const s = event.target.value.trim().toLowerCase();
        this.countries2 = Countries.filter(country => {
            return ~country.name.toLowerCase().indexOf(s) || ~country.timezone.toLowerCase().indexOf(s);
        });
    }

    resetTimezone2Search() {
        this.timezone2SearchInput.nativeElement.value = '';
        this.timezone2SearchInput.nativeElement.focus();
        this.countries2 = Countries;
    }

    emitClient() {
        this.modifiedClient.emit(this.clientForm);
        //Make all inputs touched to show if there is an error in any input
        Object.keys(this.clientForm.controls).forEach(controlName => {  
            const control = this.clientForm.get(controlName);
            control.markAsTouched();
        });
    }

    searchForCountry(event): void {
        const name = event.target.value.trim().toLowerCase();
        if (name) {
            this.countriesCodes = this.countriesCodes.filter(country => country.name.toLowerCase().includes(name));
        } else {
            this.resetCountrySearch();
        }
    }

    resetCountrySearch(): void {
        this.countrySearchInput.nativeElement.value = '';
        this.countrySearchInput.nativeElement.focus();
        this.countriesCodes = CountriesCodes;
    }

    codeOfCountry(countryCode: string): any {
        return this.countriesCodes.find(country => country.code === countryCode);
    }

    async validateAddress(): Promise<void> {
        this.isLoading = true;

        const client = this.clientForm.getRawValue();
        const listOfcurrentAddress =
            {
                address: client.address,
                city: client.city,
                country: this.country[client.country].name,
                zipCode: client.zipCode
            };

        await this._generalService.validateAddress(listOfcurrentAddress, false).then((validatedAddressInDetails: any)=>{
            this.isLoading = false;
            let correctedZipCode: string;

            if (validatedAddressInDetails['postal_code']) {

                correctedZipCode = validatedAddressInDetails['postal_code'];

                if (validatedAddressInDetails['postal_code_suffix']) {
                    correctedZipCode += '-' + validatedAddressInDetails['postal_code_suffix'];
                }
            }

            const fullAddress = [validatedAddressInDetails.address, validatedAddressInDetails['locality,political'] || validatedAddressInDetails['postal_town'],
                                    validatedAddressInDetails['country,political'], correctedZipCode].filter(a=>a).join(', ');

            if (this.clientForm.get('address').value === validatedAddressInDetails.address &&
                (this.clientForm.get('city').value === validatedAddressInDetails['locality,political'] ||
                this.clientForm.get('city').value === validatedAddressInDetails['postal_town']) &&
                this.clientForm.get('zipCode').value === correctedZipCode)
            {
                this.validated = true;
                return;
            }

            const confirmation = this._fuseConfirmationService.open({
                title: 'Confirm validated address',
                message: `
                <div class="flex flex-row flex-auto justify-center mt-2">
                    <div class="flex flex-col text-left text-sm font-semibold  pl-1">
                        <p>
                            <span class="dark:text-white text-gray-600 font-bold text-md">Change address to: </span>
                            ${fullAddress}
                        </p>
                        <p class="mt-2">
                            <span class="dark:text-white text-gray-600 font-bold text-md"> Instead of: </span>
                            ${Object.values(listOfcurrentAddress).join(' ')}
                        </p>
                    </div>
                </div>
                `,
                icon:{
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'primary',
                },
                actions: {
                    confirm: {
                        label: 'Confirm',
                        color: 'primary',
                    },

                    cancel:
                    {
                        show: true,
                        label: 'Cancel'
                    }
                },
            });

            // Confirm Action
            confirmation.afterClosed().subscribe(async (result) => {
                // update city, address, zip code
                if ( result === 'confirmed' )
                {
                    this.validated = true;

                    this.clientForm.patchValue({address: validatedAddressInDetails.address});

                    if (validatedAddressInDetails['locality,political'] || validatedAddressInDetails['postal_town']) {
                        const correctedCity = validatedAddressInDetails['locality,political'] || validatedAddressInDetails['postal_town'];
                        this.clientForm.patchValue({city: correctedCity});
                    }

                    if (validatedAddressInDetails['postal_code']) {
                        this.clientForm.patchValue({zipCode: correctedZipCode});
                    }
                    this._assessment.alertMessage.next('Address validated!');
                }
            });
        }).catch((erorr)=> {
            this._assessment.alertMessage.next(erorr);
            this.isLoading = false;
        });
    }
}
