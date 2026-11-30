<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FilterRekapHasilRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:250'],
            'kode_biro' => [
                'nullable',
                'string',
                'max:191',
                Rule::exists('biros', 'kode_biro'),
            ],
            'siklus_uuid' => ['nullable', 'uuid', 'exists:sikluses,uuid'],
        ];
    }
}
